import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import {
  createUltrahumanPersonalClient,
  createUltrahumanOAuthClient,
  createUltrahumanOAuth,
  ultrahumanAuthorizationUrl,
  selectUltrahumanMetrics,
  readUltrahumanPpg,
  createUltrahumanPpgDownloader,
  createUltrahumanProvider,
  ultrahumanCalendarDate,
} from '../dist/cloud/ultrahuman.js';
import { createHealthApi } from '../dist/api/index.js';
import { ultrahumanDevice } from '../dist/api/sources.js';
import { CloudError, createCloudEngine } from '../dist/cloud/index.js';
import { createNodeCloudStore } from '../dist/cloud/node.js';
const date = '2026-10-22',
  now = Date.UTC(2026, 9, 22, 12),
  error = (code) => (e) => e instanceof CloudError && e.code === code;
const daily = () => ({
  data: {
    metrics: {
      [date]: [
        {
          type: 'hr',
          object: {
            values: [
              { timestamp: 0, value: 0 },
              { timestamp: 1, value: null },
            ],
            unit: 'BPM',
          },
        },
        {
          type: 'sleep',
          object: { score: 0, details: { sleep_graph: { data: [{ start: 0, end: 1, type: 'awake' }] } } },
        },
        { type: 'future', object: { quality: null } },
      ],
    },
  },
  error: null,
  status: 200,
});
function fixture(raw = daily(), extra = {}) {
  const calls = [];
  return {
    calls,
    client: createUltrahumanPersonalClient({
      token: 'synthetic-personal',
      request: async (q) => {
        calls.push(q);
        return { data: typeof raw === 'function' ? raw(q) : raw, headers: {} };
      },
      ...extra,
    }),
  };
}
test('personal native daily shape, zero/null/future fields and request identity remain intact', async () => {
  const raw = daily(),
    f = fixture(raw);
  assert.equal(f.calls.length, 0);
  const data = await f.client.daily({ date });
  assert.strictEqual(data, raw);
  assert.equal(f.calls[0].headers.authorization, 'synthetic-personal');
  assert.equal(new URL(f.calls[0].url).pathname, '/api/v1/partner/daily_metrics');
  assert.equal(data.data.metrics[date][0].object.values[1].value, null);
  assert.equal(selectUltrahumanMetrics(data, ['hr']).days[date][0], raw.data.metrics[date][0]);
  assert.equal(data.data.metrics[date][2].type, 'future');
});
test('all five personal reads use fixed host-owned subject and explicit documented parameters', async () => {
  const f = fixture(
    (q) =>
      new URL(q.url).pathname.endsWith('blood_test_report_details')
        ? { data: { report_id: '9007199254740993' }, error: null, status: 200 }
        : { data: {}, error: null, status: 200 },
    { targetEmail: 'consenting@example.test' },
  );
  await f.client.home({ mac_address: 'AA:BB:CC:DD:EE:FF', metrics: ['co2', 'temp'], start_date: date });
  await f.client.ppgRecordings({ status: 'completed', start_epoch: 0, end_epoch: 3600, limit: 50 });
  await f.client.bloodReports({ start_date: '2026-01-01', end_date: date, type: 'external' });
  await f.client.bloodReport('9007199254740993');
  for (const call of f.calls) {
    assert.equal(new URL(call.url).searchParams.get('email'), 'consenting@example.test');
    assert.equal(call.numericMode, 'lossless-integers');
  }
  assert.equal(f.calls.length, 4);
});
test('invalid dates, mixed ranges, foreign selectors, excessive ranges and unknown values fail before network', async () => {
  const f = fixture();
  for (const input of [
    { date: '2026-02-30' },
    { date, start_epoch: 0, end_epoch: 1 },
    { start_epoch: 0 },
    { start_epoch: 0, end_epoch: 7 * 86400 + 1 },
    { date, email: 'foreign@example.test' },
    {},
  ])
    await assert.rejects(f.client.daily(input), CloudError);
  await assert.rejects(f.client.home({ mac_address: 'bad', metrics: ['co2'] }));
  await assert.rejects(f.client.home({ mac_address: 'AA:BB:CC:DD:EE:FF', metrics: ['invented'] }));
  await assert.rejects(f.client.ppgRecordings({ limit: 51 }));
  await assert.rejects(f.client.ppgRecordings({ status: 'failed' }));
  await assert.rejects(f.client.bloodReports({ start_date: '2025-01-01', end_date: date }));
  await assert.rejects(f.client.bloodReport('../x'));
  assert.equal(f.calls.length, 0);
});
test('native error bodies and mismatched blood report IDs fail visibly without disclosing provider text', async () => {
  await assert.rejects(
    fixture({ data: {}, error: 'private', status: 200 }).client.daily({ date }),
    error('provider-error'),
  );
  await assert.rejects(
    fixture({ data: { report_id: 2 }, error: null, status: 200 }).client.bloodReport(1),
    error('protocol'),
  );
  await assert.rejects(
    fixture({ data: { metrics: { bad: [] } }, error: null, status: 200 }).client.daily({ date }),
    CloudError,
  );
});
test('common getters preserve native payload identity and capabilities without treating PPG sessions as live waves', async () => {
  const raw = daily(),
    f = fixture((q) =>
      new URL(q.url).pathname.endsWith('ppg_recordings')
        ? { data: { recordings: [], has_more: true }, error: null, status: 200 }
        : raw,
    ),
    d = await createHealthApi({ ring: ultrahumanDevice(f.client) }).start('ring');
  const hr = await d.getHeartRate({ date }),
    sleep = await d.getSleep({ date }),
    ppg = await d.getPpg();
  assert.equal(hr.status, 'ok');
  assert.strictEqual(hr.raw, raw);
  assert.equal(hr.data.heartRate.days[date][0].object.values[0].value, 0);
  assert.equal(sleep.status, 'ok');
  assert.equal(sleep.data.sleep.days[date][0].object.score, 0);
  assert.equal(ppg.raw.data.has_more, true);
  assert.equal((await d.getEeg()).status, 'unsupported');
  assert.strictEqual(d.api, f.client);
  assert.equal('specific' in d, false);
  await d.disconnect();
});
test('OAuth resources use distinct Bearer routes and enforce scope before any request', async () => {
  const calls = [],
    raw = { unspecifiedNativeEnvelope: true },
    client = createUltrahumanOAuthClient({
      request: async (q) => {
        calls.push(q);
        return { data: raw, headers: {} };
      },
      accessToken: 'oauth-fixture',
      scopes: ['ring_data'],
    });
  assert.strictEqual(await client.metrics({ date }), raw);
  assert.equal(calls[0].headers.authorization, 'Bearer oauth-fixture');
  assert.equal(new URL(calls[0].url).pathname, '/api/partners/v1/user_data/metrics');
  assert.throws(() => client.userInfo(), error('forbidden'));
  assert.equal(calls.length, 1);
});
test('confidential OAuth code/refresh/revoke retain exact form, rotation and response expiry', async () => {
  const calls = [],
    oauth = createUltrahumanOAuth({
      clientId: 'client',
      clientSecret: 'fixture-secret',
      request: async (q) => {
        calls.push(q);
        return {
          data: q.url.endsWith('revoke')
            ? null
            : {
                access_token: 'new',
                refresh_token: 'rotated',
                token_type: 'Bearer',
                expires_in: 17,
                scope: 'profile ring_data',
                created_at: 0,
              },
          headers: {},
        };
      },
    }),
    url = new URL(
      ultrahumanAuthorizationUrl({
        clientId: 'client',
        redirectUri: 'https://app.test/cb',
        state: 'one-use',
        scopes: ['profile', 'ring_data'],
      }),
    );
  assert.equal(url.searchParams.get('state'), 'one-use');
  assert.equal(url.origin, 'https://auth.ultrahuman.com');
  const token = await oauth.exchange({ code: 'fixture-code', redirectUri: 'https://app.test/cb' });
  assert.equal(token.expiresInSeconds, 17);
  assert.equal(
    (await oauth.refresh({ refreshToken: token.refreshToken, scopes: token.scopes })).refreshToken,
    'rotated',
  );
  await oauth.revoke(token.accessToken);
  assert.equal(new URLSearchParams(calls[1].body).get('refresh_token'), 'rotated');
  assert.equal(calls[2].allowEmptyResponse, true);
  assert.equal(
    calls.every((c) => c.method === 'POST'),
    true,
  );
});
test('OAuth missing rotation/invalid scope and insecure redirects do not become valid sessions', async () => {
  const oauth = createUltrahumanOAuth({
    clientId: 'client',
    clientSecret: 'fixture',
    request: async () => ({
      data: { access_token: 'a', token_type: 'Bearer', expires_in: 1, scope: 'invented' },
      headers: {},
    }),
  });
  await assert.rejects(oauth.refresh({ refreshToken: 'r', scopes: ['profile'] }), CloudError);
  assert.throws(
    () =>
      ultrahumanAuthorizationUrl({
        clientId: 'x',
        redirectUri: 'http://remote.test',
        state: 's',
        scopes: ['profile'],
      }),
    CloudError,
  );
  assert.throws(
    () => createUltrahumanOAuthClient({ request: async () => {}, accessToken: 'x', scopes: ['invented'] }),
    CloudError,
  );
});
async function* chunks(bytes, step = 1) {
  for (let i = 0; i < bytes.length; i += step) yield bytes.subarray(i, i + step);
}
test('PPG NDJSON fragmented UTF-8/CRLF preserves original values, extensions and record timestamps', async () => {
  const source = '{ "ts":0,"samples":[0,-1,2.5],"quality":null,"label":"μ"}\r\n{"ts":1,"samples":[]}';
  const records = [];
  for await (const r of readUltrahumanPpg(chunks(new TextEncoder().encode(source)))) records.push(r);
  assert.equal(records.length, 2);
  assert.deepEqual(records[0].raw.samples, [0, -1, 2.5]);
  assert.equal(records[0].raw.label, 'μ');
  assert.ok(records[0].text.includes('"quality":null'));
  assert.equal(records[1].raw.ts, 1);
});
test('PPG parser rejects invalid numeric payloads and enforces line/total/sample/UTF8 bounds', async () => {
  const read = async (s, o) => {
    for await (const _ of readUltrahumanPpg(chunks(new TextEncoder().encode(s), 500), o)) {
    }
  };
  for (const s of [
    '{"ts":0,"samples":["bad"]}',
    '{"ts":-1,"samples":[]}',
    '{"ts":0,"samples":[1e999]}',
    '{}',
  ])
    await assert.rejects(read(s), CloudError);
  await assert.rejects(read('{"ts":0,"samples":[1,2]}', { maxSamplesPerLine: 1 }), CloudError);
  await assert.rejects(read('{"ts":0,"samples":[]}', { maxLineBytes: 4 }), CloudError);
  await assert.rejects(read('{"ts":0,"samples":[]}', { maxBytes: 4 }), CloudError);
  await assert.rejects(async () => {
    for await (const _ of readUltrahumanPpg(chunks(new Uint8Array([255, 10])))) {
    }
  });
});
test('PPG consumer return/abort close upstream and never prefetch the next chunk', async () => {
  let pulls = 0,
    closed = 0;
  async function* input() {
    try {
      pulls++;
      yield new TextEncoder().encode('{"ts":0,"samples":[]}\n{"ts":1,"samples":[]}\n');
      pulls++;
      yield new Uint8Array();
    } finally {
      closed++;
    }
  }
  const controller = new AbortController(),
    reader = readUltrahumanPpg(input(), { signal: controller.signal });
  assert.equal((await reader.next()).value.raw.ts, 0);
  assert.equal(pulls, 1);
  controller.abort();
  await assert.rejects(reader.next(), error('closed'));
  assert.equal(closed, 1);
  const early = readUltrahumanPpg(input());
  await early.next();
  await early.return();
  assert.equal(closed, 2);
});
test('PPG download uses explicit host/origin/expiry/size policy and never forwards account headers', async () => {
  const calls = [],
    approvals = [],
    downloader = createUltrahumanPpgDownloader({
      allowedOrigins: ['https://ppg.example.test'],
      now: () => now,
      maxResponseBytes: 8,
      authorize: (x) => approvals.push(x.sessionId),
      requestBytes: async (q) => {
        calls.push(q);
        return { bytes: new Uint8Array([1, 2]), contentType: 'application/gzip' };
      },
    }),
    record = {
      session_id: 'session',
      status: 'completed',
      download_url: 'https://ppg.example.test/data?signature=private',
      download_expires_at: new Date(now + 1000).toISOString(),
    };
  assert.deepEqual([...(await downloader.download(record)).bytes], [1, 2]);
  assert.deepEqual(approvals, ['session', 'session']);
  assert.equal('headers' in calls[0], false);
  for (const extra of [
    { status: 'recording' },
    { download_url: 'https://evil.test/x' },
    { download_expires_at: new Date(now - 1).toISOString() },
  ])
    await assert.rejects(downloader.download({ ...record, ...extra }), error('forbidden'));
  assert.equal(calls.length, 1);
});
test('calendar policy honors the configured timezone without converting native readings', () => {
  assert.equal(ultrahumanCalendarDate('America/Los_Angeles', Date.UTC(2026, 9, 22, 1)), '2026-10-21');
  assert.equal(ultrahumanCalendarDate('Asia/Tokyo', Date.UTC(2026, 9, 22, 23)), '2026-10-23');
});
test('daily scheduler persists/restarts bounded calendar pages and purges through a real encrypted store worker', async (t) => {
  const store = await createNodeCloudStore({ path: ':memory:', encryptionKey: randomBytes(32) }),
    calls = [],
    provider = createUltrahumanProvider({
      authentication: { kind: 'personal-token' },
      verifyIdentity: async () => 'verified-upstream-subject-fixture',
      calendarDate: () => date,
      historyStartDate: '2026-10-21',
      minimumSyncIntervalMs: 60000,
    }),
    engine = createCloudEngine({
      providers: [{ ...provider, rate: { app: [{ limit: 60, windowMs: 60000 }] } }],
      store,
      clock: () => now,
      random: () => 0,
      authorize: ({ principalId, target }) => {
        if (target.ownerId !== 'owner' || (principalId !== undefined && principalId !== 'owner'))
          throw Error('denied');
      },
      fetch: async (url, init) => {
        calls.push({ url, init });
        return new Response(JSON.stringify(daily()), { headers: { 'content-type': 'application/json' } });
      },
    });
  t.after(async () => {
    await engine.stop();
    await store.close();
  });
  const account = await engine.link({
    principalId: 'owner',
    target: {
      id: 'account',
      providerId: 'ultrahuman',
      ownerId: 'owner',
      targetUserId: 'participant',
      providerUserId: 'verified-upstream-subject-fixture',
      environment: 'production',
    },
    credential: { kind: 'personal-token', accessToken: 'synthetic', scopes: [] },
  });
  assert.deepEqual(account.scopes, []);
  await engine.enqueue({ principalId: 'owner', accountId: 'account', metric: 'daily' });
  const result = await engine.runDue();
  assert.ok(result.every((r) => r.code === 'ok'));
  const read = await engine.read({ principalId: 'owner', accountId: 'account', metric: 'daily' });
  assert.deepEqual(
    read.records.map((r) => r.id),
    ['2026-10-21', '2026-10-22'],
  );
  assert.equal(read.records[0].source.targetUserId, 'participant');
  assert.equal(read.records[0].data.clock, 'upstream-user-latest-timezone');
  assert.ok(calls.length >= 3);
  await assert.rejects(engine.read({ principalId: 'intruder', accountId: 'account', metric: 'daily' }));
  await engine.disconnect({ principalId: 'owner', accountId: 'account' });
  await engine.purgeAccount({ principalId: 'owner', accountId: 'account' });
  assert.equal((await store.invoke('stats', {})).records, 0);
});
test('polling cannot invent identity, accept foreign cursors or exceed bounded history', async () => {
  assert.throws(
    () => createUltrahumanProvider({ authentication: { kind: 'personal-token' }, calendarDate: () => date }),
    CloudError,
  );
  const provider = createUltrahumanProvider({
      authentication: { kind: 'personal-token' },
      verifyIdentity: async () => 'different',
      calendarDate: () => date,
      historyStartDate: '2020-01-01',
      maxDaysPerCycle: 10,
    }),
    ctx = {
      nowMs: now,
      target: { providerUserId: 'expected' },
      credential: { kind: 'personal-token', accessToken: 'fixture', scopes: [] },
      request: async () => ({ data: daily(), headers: {} }),
    };
  await assert.rejects(provider.verify(ctx), error('forbidden'));
  await assert.rejects(provider.fetchPage({ ...ctx, metric: 'daily', cursor: null }), error('capacity'));
  await assert.rejects(
    provider.fetchPage({ ...ctx, metric: 'daily', cursor: { v: 1, subject: 'foreign' } }),
    CloudError,
  );
});

test('OAuth engine uses one-use state and persists rotated refresh credentials before metric reads',async t=>{
 const store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)});let clock=now,refreshes=0;const seen=[];
 const p=createUltrahumanProvider({authentication:{kind:'oauth2',clientId:'client',clientSecret:'fixture-secret',redirectUri:'https://app.test/callback',scopes:['profile','ring_data']},verifyIdentity:async()=> 'verified-oauth-subject-fixture',calendarDate:()=>date});
 const engine=createCloudEngine({providers:[{...p,rate:{app:[{limit:60,windowMs:60000}]}}],store,clock:()=>clock,authorize:()=>{},fetch:async(url,init)=>{
  const u=new URL(url),body=new URLSearchParams(init.body);seen.push({url,authorization:new Headers(init.headers).get('authorization')});
  if(u.pathname.endsWith('/token')){if(body.get('grant_type')==='refresh_token'){assert.equal(body.get('refresh_token'),'first-refresh');refreshes++;return Response.json({access_token:'new-access',refresh_token:'rotated-refresh',token_type:'Bearer',expires_in:3600,scope:'profile ring_data'});}return Response.json({access_token:'first-access',refresh_token:'first-refresh',token_type:'Bearer',expires_in:3600,scope:'profile ring_data'});}
  return Response.json({nativeOAuthResponse:true});
 }});t.after(async()=>{await engine.stop();await store.close();});
 const flow=new URL((await engine.beginAuthorization({principalId:'owner',target:{id:'oauth',providerId:'ultrahuman',ownerId:'owner',targetUserId:'participant',environment:'production'}})).authorizationUrl),state=flow.searchParams.get('state');
 const account=await engine.completeAuthorization({principalId:'owner',providerId:'ultrahuman',state,code:'fixture'});
 await assert.rejects(engine.completeAuthorization({principalId:'owner',providerId:'ultrahuman',state,code:'replay'}),CloudError);
 clock+=3600*1000;await engine.enqueue({principalId:'owner',accountId:'oauth',metric:'daily'});assert.ok((await engine.runDue()).every(r=>r.code==='ok'));assert.equal(refreshes,1);
 const credential=await store.invoke('getCredential',{id:'oauth',generation:account.generation});assert.equal(credential.refreshToken,'rotated-refresh');assert.equal(seen.at(-1).authorization,'Bearer new-access');
});
