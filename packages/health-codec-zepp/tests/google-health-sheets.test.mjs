import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCloudEngine } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';
import { createGoogleHealthProvider } from 'health-codec/cloud/google-health';
import { createGoogleHealthSheetPublisher, projectGoogleHealthWindow } from '../lib/google-health-sheets.mjs';
import { readWearableSheet } from '../lib/google-sheets.mjs';
import { createMemoryState } from '../server/state-store.mjs';
import { startGoogleHealthCloud } from '../server/google-health-cloud.mjs';
import { sheetsFixture } from './sheets-fixture.mjs';

test('optional host cloud setup connects with its own OAuth callback and polls the selected metric', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hc-google-health-'));
  const scopes = ['profile', 'activity_and_fitness'].map(name => 'https://www.googleapis.com/auth/googlehealth.' + name + '.readonly');
  const queried = [];
  let cloud;
  try {
    cloud = await startGoogleHealthCloud({ directory, clientId: 'health-client', clientSecret: 'fixture-secret', stateKey: randomBytes(32),
      redirectUri: 'http://127.0.0.1:8789/oauth/google-health/callback', ownerId: 'owner', targetUserId: 'participant', metrics: ['steps'],
      fetch: async url => {
        const route = new URL(url);
        queried.push(route.pathname);
        if (route.origin === 'https://oauth2.googleapis.com') return Response.json({ access_token: 'fixture-access', refresh_token: 'fixture-refresh', expires_in: 3600, scope: scopes.join(' '), token_type: 'Bearer' });
        if (route.pathname.endsWith('/identity')) return Response.json({ healthUserId: 'health-123' });
        return Response.json({ dataPoints: [] });
      },
    });
    assert.equal((await cloud.status()).connected, false);
    const flow = new URL(await cloud.begin());
    assert.equal(flow.searchParams.get('redirect_uri'), 'http://127.0.0.1:8789/oauth/google-health/callback');
    await cloud.complete({ code: 'fixture-code', state: flow.searchParams.get('state') });
    assert.equal((await cloud.status()).connected, true);
    for (let attempts = 0; attempts < 100 && !queried.some(path => path.endsWith('/dataTypes/steps/dataPoints')); attempts++) await new Promise(resolve => setTimeout(resolve, 10));
    assert.ok(queried.some(path => path.endsWith('/dataTypes/steps/dataPoints')));
    await cloud.disconnect();
    assert.equal((await cloud.status()).connected, false);
  } finally { await cloud?.close(); await rm(directory, { recursive: true, force: true }); }
});

test('Google Health reports partial consent, restores missing schedules and reconnects only the bound identity', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'hc-google-health-recovery-'));
  const prefix = 'https://www.googleapis.com/auth/googlehealth.';
  const scopes = ['profile', 'activity_and_fitness'].map(name => prefix + name + '.readonly');
  const today = new Date().toISOString().slice(0, 10);
  const stateKey = randomBytes(32);
  let cloud, store, subject = 'health-123', revoked = false, forbidden = false;
  const calls = [];
  const options = {
    directory, clientId: 'health-client', clientSecret: 'fixture-secret', stateKey,
    redirectUri: 'http://127.0.0.1:8789/oauth/google-health/callback', ownerId: 'owner', targetUserId: 'participant',
    metrics: ['steps', 'nutrition-log'], historyStart: today,
    fetch: async (url, init) => {
      const route = new URL(url);
      if (route.origin === 'https://oauth2.googleapis.com') {
        const grant = new URLSearchParams(init.body).get('grant_type');
        calls.push(grant);
        if (grant === 'refresh_token' && revoked) return Response.json({ error: 'invalid_grant' }, { status: 400 });
        return Response.json({ access_token: 'fixture-access', refresh_token: 'fixture-refresh', expires_in: revoked ? 1 : 3600,
          scope: scopes.join(' '), token_type: 'Bearer' });
      }
      if (route.pathname.endsWith('/identity')) return Response.json({ healthUserId: subject });
      calls.push(route.pathname.split('/').at(-2));
      if (forbidden) return Response.json({ error: 'not-authorized' }, { status: 403 });
      return Response.json({ dataPoints: [] });
    },
  };
  const until = async predicate => {
    for (let attempt = 0; attempt < 100; attempt++) {
      const status = await cloud.status();
      if (predicate(status)) return status;
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    assert.fail('timed out waiting for the acquisition status');
  };
  const connect = async () => {
    const url = new URL(await cloud.begin());
    await cloud.complete({ code: 'fixture-code', state: url.searchParams.get('state') });
  };
  const accountId = 'google-health-account';
  const openStore = () => createNodeCloudStore({ path: join(directory, 'google-health.sqlite'), encryptionKey: stateKey });
  try {
    cloud = await startGoogleHealthCloud(options);
    assert.equal((await cloud.status()).accountState, 'unlinked');
    await connect();
    await assert.rejects(cloud.begin(), /already-connected/);
    const poll = await until(status => status.acquisition[0].dueAtMs > Date.now() + 10000);
    assert.equal(poll.acquisition[1].state, 'missing-grant');
    assert.ok(calls.includes('steps'));
    assert.ok(!calls.includes('nutrition-log'));
    assert.doesNotMatch(JSON.stringify(poll), /fixture-access|fixture-refresh|health-123/);
    await cloud.close();
    cloud = undefined;
    await assert.rejects(startGoogleHealthCloud({ ...options, targetUserId: 'other-participant' }), /account-mismatch/);
    cloud = await startGoogleHealthCloud(options);
    assert.equal((await cloud.status()).acquisition[0].dueAtMs, poll.acquisition[0].dueAtMs);
    await cloud.close();
    cloud = undefined;

    store = await openStore();
    const account = await store.invoke('getAccount', { id: accountId });
    await store.invoke('enqueue', { accountId, generation: account.generation, metric: 'steps',
      nowMs: Date.now(), minIntervalMs: 0, intervalMs: null });
    await store.close();
    store = undefined;
    cloud = await startGoogleHealthCloud(options);
    assert.equal((await cloud.status()).acquisition[0].state, 'scheduled');
    await cloud.disconnect();
    assert.equal((await cloud.status()).accountState, 'revoked');
    subject = 'other-health-identity';
    await assert.rejects(connect(), { code: 'forbidden' });
    assert.equal((await cloud.status()).accountState, 'revoked');
    subject = 'health-123';
    revoked = true;
    await connect();
    const failed = await until(status => status.accountState === 'reauthorization-required');
    assert.equal(failed.connected, false);
    assert.equal(failed.acquisition[0].state, 'reauthorization-required');
    assert.ok(calls.includes('refresh_token'));
    revoked = false;
    forbidden = true;
    await connect();
    assert.equal((await cloud.status()).accountState, 'active');
    const blocked = await until(status => status.acquisition[0].state === 'blocked');
    assert.equal(blocked.acquisition[0].code, 'forbidden');
    const callCount = calls.length;
    await cloud.close();
    cloud = await startGoogleHealthCloud(options);
    assert.equal((await cloud.status()).acquisition[0].state, 'blocked');
    assert.equal(calls.length, callCount);
  } finally { await cloud?.close(); await store?.close(); await rm(directory, { recursive: true, force: true }); }
});

test('Google Health polling publishes completed windows and reconciles late corrections, duplicates and removals', async () => {
  const day = Date.UTC(2026, 10, 12);
  let now = day + 3600000, records = [];
  const time = '2026-11-12T00:00:00.000000001Z';
  const point = { steps: { count: '0', interval: { startTime: time, endTime: '2026-11-12T00:01:00Z' } },
    dataSource: { platform: 'FITBIT', device: { formFactor: 'FITNESS_BAND', displayName: 'Charge 6', manufacturer: 'Fitbit' } } };
  const scopes = ['profile', 'activity_and_fitness'].map(name => 'https://www.googleapis.com/auth/googlehealth.' + name + '.readonly');
  const provider = createGoogleHealthProvider({ clientId: 'fixture-client', clientSecret: 'fixture-secret', redirectUri: 'https://example.test/oauth',
    scopes, dataTypes: ['steps'], historyStart: '2026-11-12' });
  const store = await createNodeCloudStore({ path: ':memory:', encryptionKey: randomBytes(32) });
  const auth = { principalId: 'owner', accountId: 'google-health-account' };
  const target = { id: auth.accountId, providerId: 'google-health', ownerId: 'owner', targetUserId: 'participant', environment: 'production' };
  const engine = createCloudEngine({ providers: [provider], store, clock: () => now,
    authorize({ target }) { assert.equal(target.targetUserId, 'participant'); },
    fetch: async url => {
      const route = new URL(url);
      if (route.origin === 'https://oauth2.googleapis.com') return Response.json({ access_token: 'fixture-access', refresh_token: 'fixture-refresh', expires_in: 3600, scope: scopes.join(' '), token_type: 'Bearer' });
      if (route.pathname.endsWith('/identity')) return Response.json({ healthUserId: 'health-123' });
      return Response.json({ dataPoints: records });
    },
  });
  try {
    const flow = new URL((await engine.beginAuthorization({ principalId: auth.principalId, target })).authorizationUrl);
    await engine.completeAuthorization({ principalId: auth.principalId, providerId: 'google-health', state: flow.searchParams.get('state'), code: 'fixture-code' });
    const sheets = sheetsFixture(), spreadsheet = 'cloud-test';
    sheets.addBook(spreadsheet);
    const publisher = createGoogleHealthSheetPublisher({ engine, ...auth, ownerId: target.ownerId, targetUserId: target.targetUserId, metrics: ['steps'], store: createMemoryState() });
    const options = { spreadsheet, getAccessToken: () => 'sheet-grant', request: sheets.request };
    const read = () => readWearableSheet({ ...options, fromTimeMs: day, toTimeMs: day + 86400000 });
    async function poll() {
      await engine.enqueue({ ...auth, metric: 'steps' });
      const jobs = await engine.runDue({ maxJobs: 32 });
      assert.ok(jobs.length && jobs.every(job => job.code === 'ok'));
      now += 3600000;
    }
    records = [point, structuredClone(point)];
    await poll();
    sheets.loseNextWriteReply();
    await assert.rejects(publisher.sync(options), /temporary/);
    assert.equal((await publisher.sync(options)).unchanged, 1);
    const initial = (await read()).rows;
    assert.equal(initial.length, 2);
    assert.notEqual(initial[0].id, initial[1].id);
    assert.equal(initial[0].value, 0);
    assert.equal(initial[0].provider, 'fitbit');
    assert.equal(initial[0].deviceType, 'fitness-band');
    assert.equal(initial[0].deviceModel, 'Charge 6');
    assert.match(initial[0].nativeJson, /000000001Z/);
    records = [{ ...point, steps: { ...point.steps, count: '5' } }];
    await poll();
    assert.equal((await publisher.sync(options)).written, 1);
    const corrected = (await read()).rows;
    assert.equal(corrected.length, 1);
    assert.equal(corrected[0].value, 5);
    assert.ok(initial.some(row => row.id === corrected[0].id));
    records = [];
    await poll();
    assert.equal((await publisher.sync(options)).written, 1);
    assert.equal((await read()).rows.length, 0);
    assert.equal((await publisher.sync(options)).written, 0);
  } finally { await engine.stop(); await store.close(); }
});

test('Google Health projection distinguishes native clocks, calories consumed, sleep and unknown device identity', async () => {
  const base = { status: 'complete', view: 'list', windowId: 'f'.repeat(64) };
  const startTime = '2026-11-11T23:50:00-08:00', endTime = '2026-11-12T07:00:00-08:00';
  const sleep = await projectGoogleHealthWindow({ ...base, dataType: 'sleep', points: [{ sleep: { interval: { startTime, endTime }, summary: { minutesAsleep: '400' } } }] }, 'account');
  assert.equal(sleep.rows[0].observedAt, Date.parse(endTime));
  assert.equal(sleep.rows[0].value, 400);
  assert.equal(sleep.rows[0].deviceType, 'unknown');
  const nutrition = await projectGoogleHealthWindow({ ...base, dataType: 'nutrition-log', points: [
    { nutritionLog: { interval: { startTime }, energy: { kcal: 0 } }, dataSource: { platform: 'FITBIT', recordingMethod: 'MANUAL' } },
    { nutritionLog: { interval: { startTime: '2026-11-12T01:30:00' }, energy: { kcal: 10 } } },
  ] }, 'account');
  assert.equal(nutrition.rows.length, 1);
  assert.equal(nutrition.missingClock, 1);
  assert.equal(nutrition.rows[0].metric, 'nutrition');
  assert.equal(nutrition.rows[0].value, 0);
  assert.equal(nutrition.rows[0].provider, 'fitbit');
  assert.equal(nutrition.rows[0].deviceModel, undefined);
});

test('dense metrics resume between bounded writes and clear a removed time slice', async () => {
  const day = Date.UTC(2026, 10, 12);
  const range = { clock: 'physical', start: new Date(day).toISOString(), end: new Date(day + 86400000).toISOString() };
  const windowId = 'e'.repeat(64);
  const heart = seconds => ({ heartRate: { sampleTime: { physicalTime: new Date(day + seconds * 1000).toISOString() }, beatsPerMinute: '60' } });
  let after = 1;
  let points = [heart(1), heart(901), heart(1801)];
  const account = { providerId: 'google-health', id: 'account', ownerId: 'owner', targetUserId: 'owner', status: 'active', generation: 'first', providerUserId: 'google-id' };
  const engine = {
    async status() { return { account }; },
    async read({ after: cursor }) { return { after, records: cursor < after ? [{ data: { windowId }, source: { generation: 'first' } }] : [] }; },
  };
  const sheets = sheetsFixture();
  sheets.addBook('dense');
  const publisher = createGoogleHealthSheetPublisher({ engine, principalId: 'owner', accountId: 'account', ownerId: 'owner', targetUserId: 'owner',
    metrics: ['heart-rate'], store: createMemoryState(), assembleWindows: () => [{ status: 'complete', view: 'list', windowId, dataType: 'heart-rate', range, points }] });
  const options = { spreadsheet: 'dense', getAccessToken: () => 'owner-token', request: sheets.request, maxWindows: 1 };
  assert.equal((await publisher.sync(options)).pending, true);
  assert.equal((await publisher.sync(options)).pending, true);
  assert.equal((await publisher.sync(options)).pending, false);
  const read = () => readWearableSheet({ ...options, fromTimeMs: day, toTimeMs: day + 86400000 });
  assert.equal((await read()).rows.length, 3);
  after++;
  points = [heart(1), heart(1801)];
  assert.equal((await publisher.sync(options)).written, 1);
  assert.deepEqual((await read()).rows.map(row => row.observedAt), [day + 1801000, day + 1000]);
});

test('Sheets publishing treats in-flight credential checks as retryable and waits before reading data', async () => {
  const account = { providerId: 'google-health', id: 'account', ownerId: 'owner', targetUserId: 'participant',
    status: 'active', generation: 'current', providerUserId: 'google-id' };
  let reads = 0;
  const engine = {
    async status() { return { account }; },
    async read() { reads++; return { records: [], after: 0 }; },
  };
  const publisher = createGoogleHealthSheetPublisher({ engine, principalId: 'owner', accountId: 'account',
    ownerId: 'owner', targetUserId: 'participant', metrics: ['steps'], store: createMemoryState() });
  const options = { spreadsheet: 'fixture', getAccessToken: () => assert.fail('no Sheets write is needed') };
  for (const key of ['refreshPending', 'verificationPending']) {
    account[key] = true;
    await assert.rejects(publisher.sync(options), { code: 'temporary' });
    account[key] = false;
  }
  assert.equal(reads, 0);
  await publisher.sync(options);
  assert.equal(reads, 1);
});
