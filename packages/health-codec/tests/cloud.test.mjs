import assert from 'node:assert/strict';
import test from 'node:test';
import { randomBytes, createHmac } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, rmdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { createServer } from 'node:http';
import { registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { createCloudEngine, CloudError, parseCloudJson, pkceChallenge, retryAfterMs, verifyHmacSha256 } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';

test('a single cloud provider and the store client load shared helpers independently of the engine', async () => {
  const loaded = new Set();
  const hook = registerHooks({
    resolve(specifier, context, next) {
      const result = next(specifier, context);
      loaded.add(result.url);
      assert.doesNotMatch(result.url, /\/dist\/cloud\/(index|store-worker)\.js$/);
      assert.notEqual(result.url, 'node:sqlite');
      return result;
    },
  });
  try {
    const { createOuraProvider } = await import('health-codec/cloud/oura');
    const storeClient = await import(new URL('../dist/cloud/node.js?isolation', import.meta.url));
    assert.ok([...loaded].some(url => url.endsWith('/dist/cloud/helpers.js')));
    assert.throws(() => createOuraProvider({}), error => error instanceof CloudError && error.code === 'invalid-input');
    await assert.rejects(storeClient.createNodeCloudStore({}), error => error instanceof CloudError && error.code === 'invalid-input');
  } finally {
    hook.deregister();
  }
});

const secret = () => ({ kind: 'oauth2', accessToken: 'synthetic-access-secret', refreshToken: 'synthetic-refresh-secret', scopes: ['activity', 'sleep'], expiresAtMs: 1800000000000 });
const binding = (id = 'account-A') => ({ id, providerId: 'fixture', ownerId: 'owner-A', targetUserId: 'participant-A', environment: 'sandbox' });
const defer = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
const pause = () => new Promise(resolve => setTimeout(resolve, 0));
const provider = extra => ({
  id: 'fixture', environment: 'sandbox', origins: ['https://fixture.example'], authKinds: ['oauth2', 'api-key', 'organization-key', 'personal-token'],
  metrics: { activity: { scopes: ['activity'], minIntervalMs: 1000 }, sleep: { scopes: ['sleep'], minIntervalMs: 60000 } },
  rate: { app: [{ limit: 100, windowMs: 60000 }], account: [{ limit: 50, windowMs: 60000 }] },
  async verify(ctx) { return { providerUserId: ctx.target.providerUserId ?? 'provider-A', scopes: ctx.credential.scopes }; },
  async fetchPage() { return { records: [{ id: 'sample-1', data: { value: 60, unit: 'bpm', quality: 'fixture', originalTime: '2026-10-21T01:02:03+02:00' } }], cursor: { since: 1 }, hasMore: false }; },
  ...extra
});
async function setup(t, overrides = {}, options = {}, storeOptions = {}) {
  const key = randomBytes(32), store = await createNodeCloudStore({ path: ':memory:', encryptionKey: key, ...storeOptions });
  const clock = { now: 1700000000000 }, events = [];
  const engine = createCloudEngine({ providers: [provider(overrides)], store, clock: () => clock.now, random: () => 0, authorize({ principalId, target }) { if (principalId !== undefined && principalId !== target.ownerId) throw Error('deny'); }, onEvent: event => events.push(event), ...options });
  t.after(async () => { await engine.stop(); await store.close(); });
  return { engine, store, key, clock, events, async link(id = 'account-A', credential = secret(), target = binding(id)) { return engine.link({ principalId: 'owner-A', target, credential }); } };
}
const enqueue = (engine, accountId = 'account-A', metric = 'activity') => engine.enqueue({ principalId: 'owner-A', accountId, metric });
const read = (engine, accountId = 'account-A', metric = 'activity', after = 0) => engine.read({ principalId: 'owner-A', accountId, metric, after });
const status = (engine, accountId = 'account-A') => engine.status({ principalId: 'owner-A', accountId });

test('bounded HTTP permits explicit PUT/DELETE administration and only empty 204 becomes JSON null', async t => {
  const calls = [];
  const s = await setup(t, { async fetchPage(ctx) {
    const changed = await ctx.request({ url: 'https://fixture.example/subscription', method: 'PUT', body: '{}' });
    const removed = await ctx.request({ url: 'https://fixture.example/subscription', method: 'DELETE' });
    return { records: [{ id: 'result', data: { changed: changed.data, removed: removed.data } }], cursor: null, hasMore: false };
  } }, { fetch: async (url, init) => { calls.push(init.method); return init.method === 'DELETE' ? new Response(null, { status: 204 }) : new Response('{"id":"sub"}'); } });
  await s.link(); await enqueue(s.engine); assert.equal((await s.engine.runDue())[0].code, 'ok'); assert.deepEqual(calls, ['PUT','DELETE']); assert.equal((await read(s.engine)).records[0].data.removed, null);
  const bad = await setup(t, { async fetchPage(ctx) { await ctx.request({ url: 'https://fixture.example/empty' }); return { records: [], cursor: null, hasMore: false }; } }, { fetch: async () => new Response('') }); await bad.link(); await enqueue(bad.engine); assert.equal((await bad.engine.runDue())[0].code, 'protocol');
});
test('targeted notification output must match its object and leave the history cursor untouched', async t => {
  const s = await setup(t, { async verifyWebhook() { return { id: 'targeted', providerUserId: 'provider-A', metrics: [], objects: [{ metric: 'activity', notification: { objectId: 'expected-object', deleted: false, eventTimeMs: 1700000000000 } }] }; } });
  await s.link(); await s.engine.ingestWebhook('fixture', { headers: {}, body: new Uint8Array() }); assert.equal((await s.engine.runDue())[0].code, 'protocol'); assert.equal((await read(s.engine)).records.length, 0);
});
test('version-1 SQLite stores upgrade atomically without losing an account, checkpoint or encrypted records', async t => {
  const path = await disk(t), key = randomBytes(32);
  const s = await setup(t, {}, {}, { path, encryptionKey: key }); await s.link(); await enqueue(s.engine); await s.engine.runDue(); await s.engine.stop(); await s.store.close();
  const db = new DatabaseSync(path); db.exec('DROP TABLE object_notifications; ALTER TABLE jobs DROP COLUMN history_requested; PRAGMA user_version=1'); db.close();
  const next = await setup(t, {}, {}, { path, encryptionKey: key });
  try { assert.equal((await read(next.engine)).records[0].id, 'sample-1'); next.clock.now += 1000; await enqueue(next.engine); assert.equal((await next.engine.runDue())[0].code, 'ok'); }
  finally { await next.engine.stop(); await next.store.close(); }
  const inspected = new DatabaseSync(path); assert.equal(inspected.prepare('PRAGMA user_version').get().user_version, 2); inspected.close();
});

test('lossless JSON integers preserve large IDs, quoted escapes and signed integer tokens without changing ordinary numbers', () => {
  const data = parseCloudJson('{"id":9007199254740993,"negative":-9007199254740995,"small":42,"float":0.01,"text":"\\\"9007199254740997\\\"","array":[1e2,9007199254740997]}', 'lossless-integers');
  assert.equal(data.id, '9007199254740993'); assert.equal(data.negative, '-9007199254740995'); assert.equal(data.small, 42); assert.equal(data.float, .01); assert.equal(data.text, '"9007199254740997"'); assert.deepEqual(data.array, [100,'9007199254740997']);
  assert.throws(() => parseCloudJson('{"bad":00}', 'lossless-integers'));
  assert.throws(() => parseCloudJson('{"bad":' + '9'.repeat(129) + '}', 'lossless-integers'), { code: 'protocol' });
});

test('webhook-only record persistence and dedupe enqueue roll back together when capacity is exhausted', async t => {
  const s = await setup(t, { async verifyWebhook() { return { id: 'event-records', providerUserId: 'provider-A', metrics: ['activity'], records: [{ metric: 'activity', record: { id: 'event-1', data: { quality: 7 } } }, { metric: 'activity', record: { id: 'event-2', data: { quality: 8 } } }] }; } }, {}, { maxRecords: 1 });
  await s.link(); await assert.rejects(s.engine.ingestWebhook('fixture', { headers: {}, body: new Uint8Array() }), { code: 'capacity' });
  const stats = await s.store.invoke('stats', {}); assert.equal(stats.events, 0); assert.equal(stats.records, 0); assert.equal(stats.jobs, 0);
});

test('notification-only logs obey current host authorization as well as scope and generation routing', async t => {
  const s = await setup(t, { async verifyWebhook() { return { id: 'denied-event', providerUserId: 'provider-A', metrics: [], records: [{ metric: 'activity', record: { id: 'event', data: 1 } }] }; } }, { authorize({ action }) { if (action === 'sync') throw Error('withdrawn'); } });
  await s.link(); assert.deepEqual(await s.engine.ingestWebhook('fixture', { headers: {}, body: new Uint8Array() }), { duplicate: false, queued: 0 }); assert.equal((await read(s.engine)).records.length, 0);
});

test('short quota spacing waits are abortable and permit multi-request operations', async t => {
  let requests = 0;
  const s = await setup(t, { rate: { app: [{ limit: 100, windowMs: 60000 }], minRequestSpacingMs: 20 }, async fetchPage(ctx) { await ctx.request({ url: 'https://fixture.example/one' }); await ctx.request({ url: 'https://fixture.example/two' }); return { records: [], cursor: 1, hasMore: false }; } }, { clock: Date.now, fetch: async () => { requests++; return new Response('{}'); } });
  await s.link(); await enqueue(s.engine); const started = Date.now(); assert.equal((await s.engine.runDue())[0].code, 'ok'); assert.equal(requests, 2); assert.ok(Date.now() - started >= 10);
  const entered = defer();
  const stopped = await setup(t, { rate: { app: [{ limit: 100, windowMs: 60000 }], minRequestSpacingMs: 1000 }, async fetchPage(ctx) { await ctx.request({ url: 'https://fixture.example/one' }); entered.resolve(); await ctx.request({ url: 'https://fixture.example/two' }); return { records: [], cursor: 1, hasMore: false }; } }, { clock: Date.now, fetch: async () => new Response('{}') });
  await stopped.link(); await enqueue(stopped.engine); const running = stopped.engine.runDue(); await entered.promise; await stopped.engine.stop(); await running; assert.equal((await stopped.store.invoke('stats', {})).records, 0);
});
async function disk(t) {
  const base = fileURLToPath(new URL('../.temp/', import.meta.url)); await mkdir(base, { recursive: true });
  const folder = await mkdtemp(join(base, 'cloud-')), path = join(folder, 'synthetic.sqlite');
  // Only exact, task-created paths inside this test directory are removed; no recursive delete.
  t.after(async () => { assert.ok(resolve(folder).startsWith(resolve(base) + '\\') || resolve(folder).startsWith(resolve(base) + '/')); for (const suffix of ['', '-wal', '-shm']) await rm(path + suffix, { force: true }); await rmdir(folder); });
  return path;
}
test('independent OAuth PKCE RFC vector and constant-time HMAC primitive', async () => {
  assert.equal(await pkceChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'), 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  const key = Buffer.from('synthetic-webhook-secret'), body = Buffer.from('1700000000.{"id":"event"}');
  const sig = createHmac('sha256', key).update(body).digest('hex');
  assert.equal(await verifyHmacSha256(key, body, sig), true); assert.equal(await verifyHmacSha256(key, Buffer.from('changed'), sig), false); assert.equal(await verifyHmacSha256(key, body, 'wrong'), false);
  assert.equal(retryAfterMs('60', 1000), 61000); assert.equal(retryAfterMs('Wed, 21 Oct 2015 07:28:00 GMT', 0), 1445412480000); assert.equal(retryAfterMs('NaN', 0), undefined);
});
test('link verifies identity and granted scopes; durable records carry immutable host routing and exact provider JSON', async t => {
  const s = await setup(t), input = binding(); const account = await s.link('account-A', secret(), input); input.targetUserId = 'other';
  await enqueue(s.engine); assert.equal((await s.engine.runDue())[0].code, 'ok');
  const page = await read(s.engine), row = page.records[0];
  assert.equal(row.source.targetUserId, 'participant-A'); assert.equal(row.source.ownerId, 'owner-A'); assert.equal(row.source.providerUserId, 'provider-A'); assert.equal(row.source.generation, account.generation);
  assert.equal(row.data.unit, 'bpm'); assert.equal(row.data.originalTime, '2026-10-21T01:02:03+02:00');
  assert.equal(JSON.stringify(await status(s.engine)).includes('synthetic-access'), false);
  assert.equal((await s.store.invoke('stats', {})).leases, 0);
});
test('all caller operations require host authorization; scheduler authorization is rechecked at commit', async t => {
  const s = await setup(t); await s.link();
  for (const method of ['read', 'enqueue', 'schedule', 'disconnect', 'status']) await assert.rejects(s.engine[method]({ principalId: 'intruder', accountId: 'account-A', metric: 'activity', everyMs: 1000 }), { code: 'forbidden' });
  let calls = 0;
  const x = await setup(t, {}, { authorize({ action }) { if (action === 'sync' && ++calls > 1) throw Error('withdrawn'); } });
  await x.link(); await enqueue(x.engine); assert.equal((await x.engine.runDue())[0].code, 'forbidden'); assert.equal((await read(x.engine)).records.length, 0);
});
test('organization key requires an explicit authorized member identity; mismatched OAuth identity and scope escalation fail', async t => {
  const s = await setup(t);
  await assert.rejects(s.link('org', { kind: 'organization-key', accessToken: 'synthetic-key', scopes: ['activity'] }, binding('org')), { code: 'invalid-input' });
  const target = { ...binding('org'), providerUserId: 'member-17' }; const account = await s.link('org', { kind: 'organization-key', accessToken: 'synthetic-key', scopes: ['activity'] }, target);
  assert.equal(account.providerUserId, 'member-17');
  const mismatch = await setup(t, { async verify() { return { providerUserId: 'other-subject', scopes: ['activity'] }; } });
  await assert.rejects(mismatch.link('other', secret(), { ...binding('other'), providerUserId: 'expected' }), { code: 'forbidden' });
  const escalation = await setup(t, { async verify() { return { providerUserId: 'A', scopes: ['not-granted'] }; } });
  await assert.rejects(escalation.link(), { code: 'forbidden' });
});
test('constructor snapshots provider metrics/rates; invalid configuration and environment mismatch touch no provider', async t => {
  const store = await createNodeCloudStore({ path: ':memory:', encryptionKey: randomBytes(32) }); t.after(() => store.close());
  const config = provider(), engine = createCloudEngine({ providers: [config], store, authorize() {} }); t.after(() => engine.stop());
  config.metrics.activity.scopes.push('new-scope'); config.rate.app[0].limit = 0;
  await engine.link({ principalId: 'owner-A', target: binding(), credential: secret() }); await enqueue(engine); assert.equal((await engine.runDue())[0].code, 'ok');
  assert.throws(() => createCloudEngine({ providers: [provider({ origins: ['http://remote.example'] })], store, authorize() {} }), CloudError);
  assert.throws(() => createCloudEngine({ providers: [provider({ rate: { app: [] } })], store, authorize() {} }), CloudError);
  await assert.rejects(engine.link({ principalId: 'owner-A', target: { ...binding('wrong'), environment: 'production' }, credential: secret() }), { code: 'forbidden' });
});
test('OAuth state is single-use, expiring, principal/provider bound, persisted and PKCE protected', async t => {
  let exchanges = 0, verifier;
  const s = await setup(t, { oauth: { authorizationUrl: 'https://fixture.example/authorize', clientId: 'fixture-client', redirectUri: 'http://127.0.0.1:8456/callback', scopes: ['activity'] }, async exchangeCode(ctx) { exchanges++; verifier = ctx.verifier; assert.equal(ctx.code, 'synthetic-code'); return { kind: 'oauth2', accessToken: 'oauth-synthetic-token', scopes: ['activity'] }; } });
  const flow = await s.engine.beginAuthorization({ principalId: 'owner-A', target: binding() }), url = new URL(flow.authorizationUrl), state = url.searchParams.get('state');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256'); assert.equal(url.searchParams.has('code_verifier'), false);
  await assert.rejects(s.engine.completeAuthorization({ principalId: 'intruder', providerId: 'fixture', state, code: 'synthetic-code' }), { code: 'forbidden' });
  await s.engine.completeAuthorization({ principalId: 'owner-A', providerId: 'fixture', state, code: 'synthetic-code' });
  assert.equal(await pkceChallenge(verifier), url.searchParams.get('code_challenge')); assert.equal(exchanges, 1);
  await assert.rejects(s.engine.completeAuthorization({ principalId: 'owner-A', providerId: 'fixture', state, code: 'synthetic-code' }), { code: 'forbidden' });
  const expired = new URL((await s.engine.beginAuthorization({ principalId: 'owner-A', target: binding('expired') })).authorizationUrl); s.clock.now += 600001;
  await assert.rejects(s.engine.completeAuthorization({ principalId: 'owner-A', providerId: 'fixture', state: expired.searchParams.get('state'), code: 'synthetic-code' }), { code: 'forbidden' }); assert.equal(exchanges, 1);
});
test('mandatory scope checks, explicit schedules and metric minimum intervals apply to manual triggers', async t => {
  const s = await setup(t); await s.link('account-A', { ...secret(), scopes: ['activity'] });
  await assert.rejects(enqueue(s.engine, 'account-A', 'sleep'), { code: 'forbidden' });
  await assert.rejects(s.engine.schedule({ principalId: 'owner-A', accountId: 'account-A', metric: 'activity', everyMs: 999 }), { code: 'invalid-input' });
  await enqueue(s.engine); await s.engine.runDue(); await enqueue(s.engine); assert.equal((await s.engine.runDue()).length, 0);
  s.clock.now += 1000; assert.equal((await s.engine.runDue()).length, 1);
  await s.engine.schedule({ principalId: 'owner-A', accountId: 'account-A', metric: 'activity', everyMs: 2000 }); s.clock.now += 1000; await s.engine.runDue();
  s.clock.now += 1999; assert.equal((await s.engine.runDue()).length, 0); s.clock.now++; assert.equal((await s.engine.runDue()).length, 1);
});

test('OAuth reconnect binds the previous generation to the one-use flow and rejects stale reconnects', async t => {
  const s = await setup(t, {
    oauth: { authorizationUrl: 'https://fixture.example/authorize', clientId: 'fixture-client', redirectUri: 'http://127.0.0.1:8456/callback', scopes: ['activity'] },
    async exchangeCode() { return { kind: 'oauth2', accessToken: 'new-synthetic-access', scopes: ['activity'] }; }
  });
  const previous = await s.link(); await s.engine.disconnect({ principalId: 'owner-A', accountId: previous.id });
  const complete = async generation => {
    const url = new URL((await s.engine.beginAuthorization({ principalId: 'owner-A', target: binding(), replaceGeneration: generation })).authorizationUrl);
    assert.equal(url.searchParams.has('replaceGeneration'), false);
    return s.engine.completeAuthorization({ principalId: 'owner-A', providerId: 'fixture', state: url.searchParams.get('state'), code: 'synthetic-code' });
  };
  await assert.rejects(complete('stale-generation'), { code: 'forbidden' });
  const current = await complete(previous.generation); assert.notEqual(current.generation, previous.generation);
  assert.equal(current.providerUserId, previous.providerUserId); assert.equal(current.targetUserId, previous.targetUserId);
  await assert.rejects(complete(previous.generation), { code: 'forbidden' });
});

test('a refresh response omitting refresh_token retains the previous nonrotated token', async t => {
  const s = await setup(t, { async refresh() { return { kind: 'oauth2', accessToken: 'next-synthetic-access', scopes: ['activity'], expiresAtMs: 1800000000000 }; } });
  const account = await s.link('account-A', { ...secret(), expiresAtMs: 1 }); await enqueue(s.engine);
  assert.equal((await s.engine.runDue())[0].code, 'ok');
  const saved = await s.store.invoke('getCredential', { id: account.id, generation: account.generation });
  assert.equal(saved.refreshToken, secret().refreshToken); assert.equal(saved.accessToken, 'next-synthetic-access');
});

test('throttling after seven transient failures keeps the job retryable without consuming another attempt', async t => {
  let reads = 0;
  const s = await setup(t, { async fetchPage() { if (++reads <= 7) throw new CloudError('transient'); throw new CloudError('rate-limited', 1700100000000); } });
  await s.link(); await enqueue(s.engine);
  for (let i = 0; i < 7; i++) { assert.equal((await s.engine.runDue())[0].code, 'transient'); s.clock.now += 100000; }
  assert.equal((await s.engine.runDue())[0].code, 'rate-limited');
  const job = (await status(s.engine)).jobs[0]; assert.equal(job.attempts, 7); assert.equal(job.state, 'pending');
});
test('pagination checkpoints commit once per page and resume across store/engine restart', async t => {
  const path = await disk(t), key = randomBytes(32), seen = []; let store = await createNodeCloudStore({ path, encryptionKey: key });
  const clock = { now: 1700000000000 }, config = provider({ async fetchPage(ctx) { seen.push(ctx.cursor); return ctx.cursor === null ? { records: [{ id: 'one', data: { value: 1 } }], cursor: 1, hasMore: true } : { records: [{ id: 'two', data: { value: 2 } }], cursor: 2, hasMore: false }; } });
  const make = () => createCloudEngine({ providers: [config], store, clock: () => clock.now, authorize() {} });
  let engine = make(); await engine.link({ principalId: 'owner-A', target: binding(), credential: secret() }); await enqueue(engine); await engine.runDue({ maxJobs: 1 }); await engine.stop(); await store.close();
  store = await createNodeCloudStore({ path, encryptionKey: key }); engine = make();
  try { await engine.runDue(); assert.deepEqual(seen, [null, 1]); assert.equal((await read(engine)).records.length, 2); } finally { await engine.stop(); await store.close(); }
});
test('duplicates, updates and deletions retain one latest record with a forward change cursor', async t => {
  let step = 0;
  const s = await setup(t, { async fetchPage() { step++; return { records: [{ id: 'same', revision: String(step), ...(step === 3 ? { deleted: true } : { data: { value: step } }) }], cursor: step, hasMore: false }; } });
  await s.link(); await enqueue(s.engine); await s.engine.runDue(); let output = await read(s.engine); const after = output.after;
  s.clock.now += 1000; await enqueue(s.engine); await s.engine.runDue(); output = await read(s.engine, 'account-A', 'activity', after); assert.equal(output.records[0].data.value, 2); const after2 = output.after;
  s.clock.now += 1000; await enqueue(s.engine); await s.engine.runDue(); output = await read(s.engine, 'account-A', 'activity', after2); assert.equal(output.records[0].deleted, true); assert.equal(output.records[0].data, undefined);
  assert.equal((await s.store.invoke('stats', {})).records, 1);
});
test('invalid pages do not advance cursors or partially store records', async t => {
  for (const output of [
    { records: [{ id: 'same', data: 1 }, { id: 'same', data: 2 }], cursor: 1, hasMore: false },
    { records: [{ id: 'bad', data: { value: NaN } }], cursor: 1, hasMore: false },
    { records: [{ id: 'bad', data: { value: 1n } }], cursor: 1, hasMore: false },
    { records: [{ id: 'bad', data: { value: 1 } }], cursor: null, hasMore: true },
    { records: [{ id: 'bad' }], cursor: 1, hasMore: false }
  ]) {
    const s = await setup(t, { async fetchPage() { return output; } }); await s.link(); await enqueue(s.engine);
    assert.equal((await s.engine.runDue())[0].code, 'protocol'); assert.equal((await read(s.engine)).records.length, 0); assert.equal((await status(s.engine)).jobs[0].state, 'blocked');
  }
});
test('storage capacity failure rolls back the entire page and checkpoint', async t => {
  const s = await setup(t, { async fetchPage() { return { records: [{ id: 'one', data: 1 }, { id: 'two', data: 2 }], cursor: 1, hasMore: false }; } }, {}, { maxRecords: 1 });
  await s.link(); await enqueue(s.engine); assert.equal((await s.engine.runDue())[0].code, 'capacity'); assert.equal((await read(s.engine)).records.length, 0);
});
test('concurrent workers sharing SQLite cannot run the same account or rotate its token twice', async t => {
  const path = await disk(t), key = randomBytes(32), stores = [];
  t.after(async () => { await Promise.all(stores.map(store => store.close())); });
  await Promise.all([0, 1].map(async () => { stores.push(await createNodeCloudStore({ path, encryptionKey: key })); }));
  let refreshes = 0, active = 0, peak = 0; const clock = { now: 1700000000000 };
  const config = provider({ async refresh(ctx) { refreshes++; await pause(); return { ...ctx.credential, accessToken: 'rotated-synthetic-access', refreshToken: 'rotated-synthetic-refresh', expiresAtMs: clock.now + 3600000 }; }, async fetchPage() { active++; peak = Math.max(peak, active); await pause(); active--; return { records: [], cursor: 1, hasMore: false }; } });
  const engines = stores.map(store => createCloudEngine({ providers: [config], store, clock: () => clock.now, authorize() {} }));
  try {
    await engines[0].link({ principalId: 'owner-A', target: binding(), credential: { ...secret(), expiresAtMs: clock.now - 1 } });
    await enqueue(engines[0]); await enqueue(engines[0], 'account-A', 'sleep'); await Promise.all(engines.map(engine => engine.runDue()));
    assert.equal(refreshes, 1); assert.equal(peak, 1); assert.equal((await status(engines[0])).account.status, 'active');
  } finally { await Promise.all(engines.map(engine => engine.stop())); await Promise.all(stores.map(store => store.close())); }
});
test('rotated token is durable before verification; rate-limited verification resumes without another refresh', async t => {
  let verifications = 0, refreshes = 0;
  const s = await setup(t, { async verify(ctx) { verifications++; if (verifications === 2) throw new CloudError('rate-limited', 1700000005000); return { providerUserId: 'provider-A', scopes: ctx.credential.scopes }; }, async refresh(ctx) { refreshes++; return { ...ctx.credential, accessToken: 'rotated-synthetic-access', refreshToken: 'rotated-synthetic-refresh', expiresAtMs: 1800000000000 }; } });
  const account = await s.link('account-A', { ...secret(), expiresAtMs: 1 }); await enqueue(s.engine); assert.equal((await s.engine.runDue())[0].code, 'rate-limited');
  let current = await status(s.engine); assert.equal(current.account.verificationPending, true);
  assert.equal((await s.store.invoke('getCredential', { id: account.id, generation: account.generation })).refreshToken, 'rotated-synthetic-refresh');
  s.clock.now += 5000; assert.equal((await s.engine.runDue())[0].code, 'ok'); assert.equal(refreshes, 1); assert.equal((await status(s.engine)).account.verificationPending, false);
});
test('ambiguous refresh interruption requires reauthorization, with no automatic reuse of old refresh token', async t => {
  let calls = 0;
  const s = await setup(t, { async refresh() { calls++; throw Error('may have consumed the old token'); } });
  await s.link('account-A', { ...secret(), expiresAtMs: 1 }); await enqueue(s.engine); assert.equal((await s.engine.runDue())[0].code, 'reauthorization-required');
  assert.equal((await status(s.engine)).account.status, 'reauthorization-required'); s.clock.now += 3600000; assert.equal((await s.engine.runDue()).length, 0); assert.equal(calls, 1);
});
test('scope loss after refresh blocks that metric before fetching; a changed subject is never committed', async t => {
  let fetches = 0;
  const s = await setup(t, { async refresh(ctx) { return { ...ctx.credential, expiresAtMs: 1800000000000, scopes: ['sleep'] }; }, async fetchPage() { fetches++; return { records: [], cursor: 1, hasMore: false }; } });
  await s.link('account-A', { ...secret(), expiresAtMs: 1 }); await enqueue(s.engine); assert.equal((await s.engine.runDue())[0].code, 'forbidden'); assert.equal(fetches, 0);
  let verified = 0;
  const x = await setup(t, { async verify(ctx) { return { providerUserId: ++verified === 1 ? 'provider-A' : 'wrong-subject', scopes: ctx.credential.scopes }; }, async refresh(ctx) { return { ...ctx.credential, expiresAtMs: 1800000000000 }; } });
  await x.link('account-A', { ...secret(), expiresAtMs: 1 }); await enqueue(x.engine); assert.equal((await x.engine.runDue())[0].code, 'reauthorization-required'); assert.equal((await read(x.engine)).records.length, 0);
});
test('webhook verification precedes routing, duplicates are durable and only authorized matching subjects/scopes queue', async t => {
  const key = Buffer.from('synthetic-signing-key');
  const s = await setup(t, { async verifyWebhook({ headers, body, nowMs }) {
    const timestamp = Number(headers['x-timestamp']);
    if (Math.abs(timestamp - nowMs) > 300000 || !await verifyHmacSha256(key, body, headers['x-signature'])) throw new CloudError('forbidden');
    const event = JSON.parse(new TextDecoder().decode(body)); return { id: event.id, providerUserId: event.subject, metrics: event.metrics };
  } });
  await s.link(); await s.link('account-B', { ...secret(), scopes: ['activity'] }, { ...binding('account-B'), providerUserId: 'provider-B' });
  const body = Buffer.from(JSON.stringify({ id: 'event-1', subject: 'provider-A', metrics: ['activity'] })), headers = { 'x-timestamp': String(s.clock.now), 'x-signature': createHmac('sha256', key).update(body).digest('hex') };
  await assert.rejects(s.engine.ingestWebhook('fixture', { body, headers: { ...headers, 'x-signature': '0'.repeat(64) } }), { code: 'forbidden' });
  assert.equal((await s.store.invoke('stats', {})).jobs, 0);
  assert.deepEqual(await s.engine.ingestWebhook('fixture', { body, headers }), { duplicate: false, queued: 1 });
  assert.deepEqual(await s.engine.ingestWebhook('fixture', { body, headers }), { duplicate: true, queued: 0 });
  await s.engine.runDue(); assert.equal((await read(s.engine, 'account-B')).records.length, 0); assert.equal((await read(s.engine)).records.length, 1);
});
test('an update webhook arriving during an active read is not lost when that page commits', async t => {
  const entered = defer(), gate = defer(); let reads = 0;
  const s = await setup(t, { async verifyWebhook() { return { id: 'event-during-fetch', providerUserId: 'provider-A', metrics: ['activity'] }; }, async fetchPage() { reads++; entered.resolve(); await gate.promise; return { records: [], cursor: reads, hasMore: false }; } });
  await s.link(); await enqueue(s.engine); const running = s.engine.runDue(); await entered.promise;
  await s.engine.ingestWebhook('fixture', { headers: {}, body: new Uint8Array() }); gate.resolve(); await running;
  assert.equal((await status(s.engine)).jobs.length, 1); s.clock.now += 1000; await s.engine.runDue(); assert.equal(reads, 2);
});
test('disconnect fences an in-flight page; explicit reconnect rotates generation and cannot rebind ownership/subject', async t => {
  const gate = defer(), entered = defer();
  const s = await setup(t, { async fetchPage() { entered.resolve(); await gate.promise; return { records: [{ id: 'late', data: 'sensitive' }], cursor: 1, hasMore: false }; } });
  const original = await s.link(); await enqueue(s.engine); const running = s.engine.runDue(); await entered.promise;
  await s.engine.disconnect({ principalId: 'owner-A', accountId: 'account-A' }); gate.resolve(); await running; assert.equal((await read(s.engine)).records.length, 0);
  assert.equal(await s.store.invoke('getCredential', { id: original.id, generation: original.generation }), null);
  await assert.rejects(s.engine.link({ principalId: 'owner-A', target: { ...binding(), targetUserId: 'different' }, credential: secret(), replaceGeneration: original.generation }), { code: 'forbidden' });
  const next = await s.engine.link({ principalId: 'owner-A', target: binding(), credential: secret(), replaceGeneration: original.generation }); assert.notEqual(next.generation, original.generation);
  await assert.rejects(s.engine.link({ principalId: 'owner-A', target: binding(), credential: secret(), replaceGeneration: original.generation }), { code: 'forbidden' });
});
test('expired job leases recover after a crash, and old owners cannot commit a page', async t => {
  const s = await setup(t); await s.link(); await enqueue(s.engine);
  const old = await s.store.invoke('claim', { nowMs: s.clock.now, leaseId: 'lease-old', leaseUntilMs: s.clock.now + 1000, maxConcurrency: 4, providers: [{ providerId: 'fixture', maxConcurrency: 2 }] });
  assert.equal((await s.engine.runDue()).length, 0); s.clock.now += 1001; assert.equal((await s.engine.runDue())[0].code, 'ok');
  await assert.rejects(s.store.invoke('commitPage', { job: old, page: { records: [], cursor: 99, hasMore: false }, nowMs: s.clock.now, minIntervalMs: 1000 }), { code: 'stale' });
});
test('app/account quotas are shared atomically across handles and denied reservations consume no quota', async t => {
  const path = await disk(t), key = randomBytes(32), a = await createNodeCloudStore({ path, encryptionKey: key }), b = await createNodeCloudStore({ path, encryptionKey: key });
  try {
    const input = { providerId: 'quota-fixture', accountId: 'A', nowMs: 60000, rate: { app: [{ limit: 3, windowMs: 60000 }], account: [{ limit: 2, windowMs: 60000 }] } };
    assert.equal(await a.invoke('reserve', input), null); assert.equal(await b.invoke('reserve', input), null); assert.equal(await a.invoke('reserve', input), 120000);
    assert.equal(await b.invoke('reserve', { ...input, accountId: 'B' }), null); assert.equal(await a.invoke('reserve', { ...input, accountId: 'C' }), 120000);
    assert.equal(await a.invoke('reserve', { ...input, nowMs: 120000 }), null);
  } finally { await a.close(); await b.close(); }
});
test('one explicit scheduler timer runs jobs and stop cancels a noncooperative provider without late commits', async t => {
  const entered = defer(), gate = defer();
  const s = await setup(t, { async fetchPage() { entered.resolve(); await gate.promise; return { records: [{ id: 'late', data: 1 }], cursor: 1, hasMore: false }; } });
  await s.link(); await enqueue(s.engine); s.engine.start(); await entered.promise; await s.engine.stop(); gate.resolve(); await pause();
  assert.equal((await s.store.invoke('stats', {})).records, 0); await assert.rejects(s.engine.runDue(), { code: 'closed' });
});
test('deadline and exponential retries are bounded, errors/events never expose provider messages or tokens', async t => {
  const s = await setup(t, { async fetchPage() { return new Promise(() => {}); } }, { jobTimeoutMs: 10 }); await s.link(); await enqueue(s.engine);
  assert.equal((await s.engine.runDue())[0].code, 'deadline'); const job = (await status(s.engine)).jobs[0]; assert.equal(job.attempts, 1); assert.equal(job.dueAtMs, s.clock.now + 1000);
  const x = await setup(t, { async fetchPage() { throw Error('synthetic-access-secret https://private?token=secret'); } }); await x.link(); await enqueue(x.engine);
  assert.equal((await x.engine.runDue())[0].code, 'provider-error'); assert.equal(JSON.stringify(x.events).includes('synthetic-access-secret'), false); assert.equal((await status(x.engine)).jobs[0].code, 'provider-error');
});
test('encrypted payloads survive restart, wrong keys/tampering fail, and secrets/provider raw data do not appear in SQLite/WAL', async t => {
  const path = await disk(t), key = randomBytes(32), store = await createNodeCloudStore({ path, encryptionKey: key });
  const engine = createCloudEngine({ providers: [provider({ async fetchPage() { return { records: [{ id: 'fixture', data: 'SYNTHETIC_PRIVATE_HEALTH_PAYLOAD' }], cursor: 'SYNTHETIC_PRIVATE_CURSOR', hasMore: false }; } })], store, authorize() {} });
  await engine.link({ principalId: 'owner-A', target: binding(), credential: secret() }); await enqueue(engine); await engine.runDue();
  const wal = await readFile(path + '-wal');
  for (const marker of ['synthetic-access-secret', 'synthetic-refresh-secret', 'SYNTHETIC_PRIVATE_HEALTH_PAYLOAD', 'SYNTHETIC_PRIVATE_CURSOR']) assert.equal(wal.includes(Buffer.from(marker)), false);
  assert.equal(wal.includes(key), false); await engine.stop(); await store.close();
  const bytes = await readFile(path); assert.equal(bytes.includes(Buffer.from('synthetic-access-secret')), false); assert.equal(bytes.includes(Buffer.from('synthetic-refresh-secret')), false); assert.equal(bytes.includes(Buffer.from('SYNTHETIC_PRIVATE_HEALTH_PAYLOAD')), false); assert.equal(bytes.includes(Buffer.from('SYNTHETIC_PRIVATE_CURSOR')), false);
  await assert.rejects(createNodeCloudStore({ path, encryptionKey: randomBytes(32) }), { code: 'store' });
  const reopened = await createNodeCloudStore({ path, encryptionKey: key }); assert.equal((await reopened.invoke('read', { accountId: 'account-A', metric: 'activity', after: 0, limit: 1 })).records[0].data, 'SYNTHETIC_PRIVATE_HEALTH_PAYLOAD'); await reopened.close();
  const db = new DatabaseSync(path); const row = db.prepare('SELECT payload FROM records LIMIT 1').get(); const damaged = Buffer.from(row.payload); damaged[20] ^= 1; db.prepare('UPDATE records SET payload=?').run(damaged); db.close();
  const tampered = await createNodeCloudStore({ path, encryptionKey: key }); await assert.rejects(tampered.invoke('read', { accountId: 'account-A', metric: 'activity', after: 0, limit: 1 }), { code: 'store' }); await tampered.close();
});
test('401 retries once after refresh and repeated rejection suspends the grant', async t => {
  let reads = 0, refreshes = 0;
  const s = await setup(t, { async fetchPage() { if (++reads === 1) throw new CloudError('unauthorized'); return { records: [], cursor: 1, hasMore: false }; }, async refresh(ctx) { refreshes++; return { ...ctx.credential, accessToken: 'new-synthetic-token' }; } });
  await s.link(); await enqueue(s.engine); assert.equal((await s.engine.runDue())[0].code, 'ok'); assert.equal(refreshes, 1); assert.equal(reads, 2);
  const x = await setup(t, { async fetchPage() { throw new CloudError('unauthorized'); }, async refresh(ctx) { return ctx.credential; } });
  await x.link(); await enqueue(x.engine); assert.equal((await x.engine.runDue())[0].code, 'unauthorized'); assert.equal((await status(x.engine)).account.status, 'reauthorization-required');
});
test('a crash marker before refresh cannot be retried with an ambiguously consumed token', async t => {
  let refreshes = 0; const s = await setup(t, { async refresh(ctx) { refreshes++; return ctx.credential; } });
  await s.link(); await enqueue(s.engine);
  const job = await s.store.invoke('claim', { nowMs: s.clock.now, leaseId: 'crashed-refresh', leaseUntilMs: s.clock.now + 1000, maxConcurrency: 4, providers: [{ providerId: 'fixture', maxConcurrency: 2 }] });
  await s.store.invoke('markRefreshing', { job, nowMs: s.clock.now }); s.clock.now += 1001;
  assert.equal((await s.engine.runDue())[0].code, 'reauthorization-required'); assert.equal(refreshes, 0);
});
test('definitive refresh rate limit clears its intent marker and retries without suspending a valid grant', async t => {
  let calls = 0;
  const s = await setup(t, { async refresh(ctx) { if (++calls === 1) throw new CloudError('rate-limited', 1700000002000); return { ...ctx.credential, expiresAtMs: 1800000000000 }; } });
  await s.link('account-A', { ...secret(), expiresAtMs: 1 }); await enqueue(s.engine);
  assert.equal((await s.engine.runDue())[0].code, 'rate-limited'); const first = await status(s.engine); assert.equal(first.account.refreshPending, false); assert.equal(first.account.status, 'active');
  s.clock.now += 2000; assert.equal((await s.engine.runDue())[0].code, 'ok'); assert.equal(calls, 2);
});
test('schedules can be disabled without making another request, and trigger floods cannot reset backoff', async t => {
  const s = await setup(t); await s.link(); await s.engine.schedule({ principalId: 'owner-A', accountId: 'account-A', metric: 'activity', everyMs: 1000 });
  await s.engine.schedule({ principalId: 'owner-A', accountId: 'account-A', metric: 'activity', everyMs: null }); assert.equal((await s.engine.runDue()).length, 0);
  const x = await setup(t, { async fetchPage() { throw new CloudError('transient'); } }); await x.link(); await enqueue(x.engine); await x.engine.runDue();
  const first = (await status(x.engine)).jobs[0]; for (let n = 0; n < 10; n++) await enqueue(x.engine);
  const second = (await status(x.engine)).jobs[0]; assert.equal(second.attempts, first.attempts); assert.equal(second.dueAtMs, first.dueAtMs); assert.equal((await x.engine.runDue()).length, 0);
});
test('provider limits do not starve a ready provider behind 128 jobs owned by a busy provider', async t => {
  const s = await setup(t); await s.link('account-000');
  const first = (await status(s.engine, 'account-000')).account;
  for (let n = 1; n <= 129; n++) await s.store.invoke('createAccount', { account: { ...first, id: `account-${String(n).padStart(3, '0')}`, generation: `generation-${n}` }, credential: secret() });
  for (let n = 0; n <= 129; n++) await enqueue(s.engine, `account-${String(n).padStart(3, '0')}`);
  const other = { ...first, id: 'z-other', providerId: 'other', generation: 'other-generation' }; await s.store.invoke('createAccount', { account: other, credential: secret() });
  await s.store.invoke('enqueue', { accountId: other.id, generation: other.generation, metric: 'activity', nowMs: s.clock.now, minIntervalMs: 1000 });
  const claim = leaseId => s.store.invoke('claim', { nowMs: s.clock.now, leaseId, leaseUntilMs: s.clock.now + 60000, maxConcurrency: 4, providers: [{ providerId: 'fixture', maxConcurrency: 1 }, { providerId: 'other', maxConcurrency: 1 }] });
  assert.equal((await claim('first')).account.providerId, 'fixture'); assert.equal((await claim('second')).account.providerId, 'other');
});
test('ciphertext byte budget rolls back a page independently of row capacity', async t => {
  const s = await setup(t, { async fetchPage() { return { records: [{ id: 'a', data: 'x'.repeat(900) }, { id: 'b', data: 'y'.repeat(900) }], cursor: 1, hasMore: false }; } }, {}, { maxRecordBytes: 1024 });
  await s.link(); await enqueue(s.engine); assert.equal((await s.engine.runDue())[0].code, 'capacity'); assert.equal((await read(s.engine)).records.length, 0);
});
test('record reads page by bytes as well as rows and preserve the continuation cursor', async t => {
  let pages = 0; const s = await setup(t, { async fetchPage() { pages++; return { records: [{ id: `large-${pages}`, data: 'x'.repeat(600000) }], cursor: pages, hasMore: pages < 8 }; } });
  await s.link(); await enqueue(s.engine); await s.engine.runDue();
  const first = await s.engine.read({ principalId: 'owner-A', accountId: 'account-A', metric: 'activity', limit: 1000 }); assert.ok(first.records.length > 0 && first.records.length < 8);
  const next = await read(s.engine, 'account-A', 'activity', first.after); assert.equal(first.records.length + next.records.length, 8);
});
test('raw JSON getters and unsafe numbers are rejected without running raw-data accessors', async t => {
  let calls = 0; const raw = []; Object.defineProperty(raw, '0', { get() { calls++; return 'must-not-run'; }, enumerable: true });
  const s = await setup(t, { async fetchPage() { return { records: [{ id: 'getter', data: raw }], cursor: 1, hasMore: false }; } }); await s.link(); await enqueue(s.engine);
  assert.equal((await s.engine.runDue())[0].code, 'protocol'); assert.equal(calls, 0);
  assert.equal(new CloudError('synthetic-secret-error').code, 'provider-error');
});
test('node store queue is finite, close idempotent, input keys preserved, and unrelated databases are rejected', async t => {
  const key = randomBytes(32), copy = Buffer.from(key), store = await createNodeCloudStore({ path: ':memory:', encryptionKey: key, maxPendingRequests: 1 });
  assert.deepEqual(key, copy); const first = store.invoke('stats', {}); await assert.rejects(store.invoke('stats', {}), { code: 'capacity' }); await first;
  const close = store.close(); assert.equal(close, store.close()); await close; await assert.rejects(store.invoke('stats', {}), { code: 'closed' });
  const path = await disk(t), db = new DatabaseSync(path); db.exec('CREATE TABLE unrelated(value TEXT)'); db.close();
  await assert.rejects(createNodeCloudStore({ path, encryptionKey: key }), { code: 'store' });
});
test('real loopback HTTP uses scoped origins, exact JSON, no redirect/cookie forwarding, and durable Retry-After', async t => {
  let mode = 'ok', requests = 0, seenHeaders;
  const server = createServer((req, res) => {
    requests++; seenHeaders = req.headers;
    if (req.url === '/identity') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ id: 'provider-A' })); return; }
    if (mode === '429') { res.writeHead(429, { 'retry-after': '12' }); res.end('SYNTHETIC_SECRET_ERROR_BODY'); return; }
    if (mode === 'redirect') { res.writeHead(302, { location: '/identity' }); res.end(); return; }
    if (mode === 'oversize') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ data: 'x'.repeat(2048) })); return; }
    res.setHeader('content-type', 'application/json'); res.setHeader('x-ratelimit-remaining', '7'); res.setHeader('set-cookie', 'secret=cookie'); res.end(JSON.stringify({ records: [{ id: 'http-1', data: { value: 0.001, unit: 'g', offset: '+05:30', status: 65535 } }], cursor: { version: 1 }, hasMore: false }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const s = await setup(t, { origins: [origin], allowHttpLoopback: true, async verify(ctx) { const response = await ctx.request({ url: `${origin}/identity`, headers: { authorization: `Bearer ${ctx.credential.accessToken}` } }); return { providerUserId: response.data.id, scopes: ctx.credential.scopes }; }, async fetchPage(ctx) { const result = await ctx.request({ url: `${origin}/data`, headers: { authorization: `Bearer ${ctx.credential.accessToken}` } }); assert.equal(result.headers['set-cookie'], undefined); return result.data; } }, { maxResponseBytes: 1024 });
  await s.link(); await enqueue(s.engine); assert.equal((await s.engine.runDue())[0].code, 'ok'); assert.equal(seenHeaders.cookie, undefined); assert.equal((await read(s.engine)).records[0].data.offset, '+05:30');
  mode = '429'; s.clock.now += 1000; await enqueue(s.engine); assert.equal((await s.engine.runDue())[0].code, 'rate-limited'); const before = requests; assert.equal((await s.engine.runDue()).length, 0); assert.equal(requests, before);
  s.clock.now += 12000; mode = 'redirect'; assert.notEqual((await s.engine.runDue())[0].code, 'ok');
  mode = 'oversize'; s.clock.now += 1000; await enqueue(s.engine); assert.equal((await s.engine.runDue())[0].code, 'protocol'); assert.equal(JSON.stringify(s.events).includes('SYNTHETIC_SECRET_ERROR_BODY'), false);
});
test('request wrapper blocks unconfigured origins, cookies and unbounded requests before network access', async t => {
  for (const request of [{ url: 'https://unconfigured.example/data' }, { url: 'https://fixture.example/data', headers: { cookie: 'secret' } }]) {
    let calls = 0; const s = await setup(t, { async fetchPage(ctx) { await ctx.request(request); return { records: [], cursor: 1, hasMore: false }; } }, { fetch: async () => { calls++; throw Error('must not reach fetch'); } });
    await s.link(); await enqueue(s.engine); assert.equal((await s.engine.runDue())[0].code, request.headers ? 'invalid-input' : 'forbidden'); assert.equal(calls, 0);
  }
  let requests = 0;
  const s = await setup(t, { async fetchPage(ctx) { for (let n = 0; n < 10; n++) await ctx.request({ url: 'https://fixture.example/data' }); return { records: [], cursor: 1, hasMore: false }; } }, { maxRequestsPerJob: 2, fetch: async () => { requests++; return new Response('{}'); } });
  await s.link(); await enqueue(s.engine); assert.equal((await s.engine.runDue())[0].code, 'capacity'); assert.equal(requests, 2);
});
