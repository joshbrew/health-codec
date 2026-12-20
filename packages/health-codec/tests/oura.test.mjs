import assert from 'node:assert/strict';
import test from 'node:test';
import { createHmac, randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, rm, rmdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { createCloudEngine, CloudError } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';
import { createOuraProvider, createOuraSandboxProvider, createOuraSubscriptionClient, createOuraDataClient, answerOuraWebhookChallenge, ouraScopes, ouraCollections } from 'health-codec/cloud/oura';

const NOW = Date.UTC(2026,9,21,12), SECRET = 'synthetic-oura-client-secret';
const auth = { principalId: 'owner', accountId: 'oura-account' };
const target = (id = 'oura-account') => ({ id, providerId: 'oura', ownerId: 'owner', targetUserId: 'participant', environment: 'production' });
const defer = () => { let resolve; const promise = new Promise(yes => { resolve = yes; }); return { promise, resolve }; };
const opts = extra => ({ clientId: 'synthetic-client', clientSecret: SECRET, redirectUri: 'https://host.example/oauth/oura', historyStartMs: NOW - 3600000, scopes: ouraScopes, rate: { app: [{ limit: 10000, windowMs: 60000 }] }, ...extra });
const token = extra => ({ token_type: 'Bearer', access_token: 'synthetic-access', refresh_token: 'synthetic-refresh', expires_in: 3600, scope: ouraScopes.join(' '), ...extra });
function fixture(call) {
  if (call.path === '/oauth/token') return token();
  if (call.path.endsWith('/personal_info')) return { id: 'oura-user', age: 34, email: 'synthetic@example.invalid' };
  if (call.path.includes('/webhook/subscription')) return { id: 'subscription-A', expiration_time: '2026-11-01T00:00:00Z' };
  const parts = call.path.split('/'), route = parts[3], id = parts[4];
  const row = route === 'heartrate' ? { timestamp: '2026-10-21T09:00:00+02:00', timestamp_unix: 1792566000000, bpm: 61, source: 'awake', quality: null } : route === 'ring_battery_level' ? { timestamp: '2026-10-21T07:00:00Z', timestamp_unix: 1792566000000, level: 0, charging: false, in_charger: true } : { id: id ?? `${route}-A`, day: '2026-10-21', bedtime_start: '2026-10-20T23:00:00+05:30', score: null, future: { large_id: '9007199254740997', quality: 0 }, hrv: { interval: 300, timestamp: '2026-10-20T23:00:00+05:30', items: [null,25.1,0] }, sleep_phase_30_sec: '12340' };
  return id ? row : { data: [row], next_token: null };
}
async function setup(t, extra = {}, route, engineOptions = {}, storeOptions = {}) {
  const provider = createOuraProvider(opts(extra)), store = await createNodeCloudStore({ path: ':memory:', encryptionKey: randomBytes(32), ...storeOptions }), requests = [], clock = { now: NOW };
  const events = [];
  const engine = createCloudEngine({ providers: [provider], store, clock: () => clock.now, random: () => 0, maxRequestsPerJob: 12,
    authorize({ target, principalId }) { if (target.ownerId !== 'owner' || principalId !== undefined && principalId !== 'owner') throw Error('denied'); }, onEvent: event => events.push(event),
    fetch: async (url, init) => {
      const parsed = new URL(url); assert.equal(parsed.origin, 'https://api.ouraring.com');
      const call = { path: parsed.pathname, query: parsed.searchParams, params: new URLSearchParams(init.body), method: init.method, headers: new Headers(init.headers), init }; requests.push(call);
      const result = route ? await route(call, () => fixture(call), clock) : fixture(call);
      if (result instanceof Response) return result;
      return new Response(JSON.stringify(result).replaceAll('"9007199254740997"', '9007199254740997'), { headers: { 'content-type': 'application/json' } });
    }, ...engineOptions });
  t.after(async () => { await engine.stop(); await store.close(); });
  async function link(binding = target()) { const flow = new URL((await engine.beginAuthorization({ principalId: 'owner', target: binding })).authorizationUrl); return engine.completeAuthorization({ principalId: 'owner', providerId: 'oura', state: flow.searchParams.get('state'), code: 'synthetic-code' }); }
  return { provider, store, engine, requests, clock, events, link, sync: async metric => { await engine.enqueue({ ...auth, metric }); return engine.runDue(); }, read: async metric => (await engine.read({ ...auth, metric })).records };
}
function webhook(extra = {}, timestamp = String(NOW / 1000), raw) {
  const event = { event_type: 'update', data_type: 'sleep', object_id: 'old-sleep', event_time: new Date(NOW - 1000).toISOString(), user_id: 'oura-user', ...extra };
  const body = Buffer.from(raw ?? JSON.stringify(event));
  return { body, headers: { 'x-oura-timestamp': timestamp, 'x-oura-signature': createHmac('sha256', SECRET).update(timestamp).update(body).digest('hex').toUpperCase() } };
}

test('Oura PKCE uses explicit scopes, server-side client authentication, exact redirect and verified upstream identity', async t => {
  const s = await setup(t); const flow = new URL((await s.engine.beginAuthorization({ principalId: 'owner', target: target() })).authorizationUrl);
  assert.equal(flow.origin, 'https://cloud.ouraring.com'); assert.equal(flow.searchParams.get('scope'), ouraScopes.join(' ')); assert.equal(flow.searchParams.get('code_challenge_method'), 'S256'); assert.equal(flow.searchParams.get('code_challenge').length, 43);
  const account = await s.engine.completeAuthorization({ principalId: 'owner', providerId: 'oura', state: flow.searchParams.get('state'), code: 'synthetic-code' });
  assert.equal(account.providerUserId, 'oura-user'); assert.deepEqual(account.scopes, ouraScopes);
  const call = s.requests[0]; assert.equal(call.params.get('client_secret'), SECRET); assert.equal(call.params.get('redirect_uri'), opts().redirectUri); assert.equal(call.params.get('code_verifier').length >= 43, true); assert.equal(call.init.redirect, 'error'); assert.equal(call.init.credentials, 'omit');
  await assert.rejects(s.engine.completeAuthorization({ principalId: 'owner', providerId: 'oura', state: flow.searchParams.get('state'), code: 'synthetic-code' }), { code: 'forbidden' });
  await assert.rejects(s.engine.link({ principalId: 'owner', target: target('forged'), credential: { kind: 'oauth2', accessToken: 'forged', scopes: ouraScopes, providerData: { candidates: ouraScopes, probe: false, binding: '0'.repeat(64) } } }), { code: 'forbidden' });
});
test('universal-link authorization is explicit and no PAT/implicit flow is advertised', () => {
  const p = createOuraProvider(opts({ authorizationMode: 'universal-link' })); assert.equal(p.oauth.authorizationUrl, 'https://developer.ouraring.com/authorize'); assert.deepEqual(p.authKinds, ['oauth2']);
  for (const extra of [{ authorizationMode: 'unknown' }, { scopes: ['stress'] }, { redirectUri: 'https://host.example/cb#fragment' }, { windowDays: 0 }]) assert.throws(() => createOuraProvider(opts(extra)));
});
test('every collection and personal-info preserve complete fields, nulls, local dates, nested series and exact integer IDs', async t => {
  const s = await setup(t); await s.link();
  for (const metric of [...Object.keys(ouraCollections), 'personal-info']) {
    const result = await s.sync(metric); assert.ok(result.every(job => job.code === 'ok'), `${metric}: ${JSON.stringify(result)}`);
    assert.ok((await s.read(metric)).length, metric);
  }
  const row = (await s.read('sleep'))[0]; assert.equal(row.data.future.large_id, '9007199254740997'); assert.deepEqual(row.data.hrv.items, [null,25.1,0]); assert.equal(row.data.bedtime_start, '2026-10-20T23:00:00+05:30'); assert.equal(row.observedTimeMs, Date.parse(row.data.bedtime_start)); assert.equal(row.data.score, null);
  assert.equal(row.source.targetUserId, 'participant'); assert.equal((await s.read('ring-battery'))[0].data.level, 0);
  for (const call of s.requests.filter(call => call.method === 'GET')) { assert.equal(call.query.has('fields'), false); assert.equal(call.query.has('latest'), false); }
  const config = s.requests.find(call => call.path.endsWith('/ring_configuration')); assert.equal(config.query.has('start_date'), false);
  assert.ok(s.requests.some(call => call.path.endsWith('/vO2_max')));
});
test('server-granted partial scopes and extapi namespace are normalized without expanding consent', async t => {
  const s = await setup(t, {}, (call, normal) => call.path === '/oauth/token' ? token({ scope: 'extapi:daily extapi:tag' }) : normal());
  assert.deepEqual((await s.link()).scopes, ['daily','tag']); await assert.rejects(s.sync('heart-rate'), { code: 'forbidden' }); await s.sync('sleep');
});
test('missing token scope probes upstream access and conservatively drops absent personal/email data', async t => {
  const s = await setup(t, {}, (call, normal) => {
    if (call.path === '/oauth/token') { const value = token(); delete value.scope; return value; }
    if (call.path.endsWith('personal_info')) return { id: 'oura-user', age: null, email: null };
    if (call.path.endsWith('heartrate') || call.path.endsWith('daily_cardiovascular_age')) return new Response('{"detail":"synthetic-sensitive-provider-message"}', { status: 403 });
    return normal();
  });
  const account = await s.link(); assert.deepEqual(account.scopes.sort(), ['daily','workout','tag','session','spo2'].sort());
  assert.equal(s.requests.filter(call => call.query.has('fields')).length, 7); await assert.rejects(s.sync('vo2-max'), { code: 'forbidden' });
  assert.equal(JSON.stringify(await s.engine.status(auth)).includes('synthetic-sensitive'), false);
});
test('explicit unknown or expanded token grants fail closed and claimed subject mismatches cannot link', async t => {
  for (const scope of ['daily unknown', 'daily']) {
    const s = await setup(t, { scopes: ['tag'] }, call => call.path === '/oauth/token' ? token({ scope }) : fixture(call)); await assert.rejects(s.link(), CloudError);
  }
  const s = await setup(t); await assert.rejects(s.link({ ...target(), providerUserId: 'wrong-user' }), { code: 'forbidden' });
});
test('pagination keeps opaque tokens and window bounds until each page commits; inclusive windows overlap safely', async t => {
  const s = await setup(t, { historyStartMs: NOW - 65 * 86400000, windowDays: 30 }, (call, normal) => {
    if (!call.path.endsWith('/sleep')) return normal();
    return { data: [{ id: call.query.get('next_token') ? 'second' : 'first', day: '2026-09-01' }], next_token: call.query.has('next_token') ? null : 'opaque+/= %' };
  }); await s.link(); assert.ok((await s.sync('sleep')).every(job => job.code === 'ok'));
  const calls = s.requests.filter(call => call.path.endsWith('/sleep')); assert.equal(calls.length, 6);
  assert.equal(calls[1].query.get('next_token'), 'opaque+/= %'); assert.equal(calls[0].query.get('start_date'), calls[1].query.get('start_date')); assert.equal(calls[1].query.get('end_date'), calls[2].query.get('start_date'));
  assert.equal((await s.read('sleep')).length, 2);
  s.clock.now += 86400000; await s.sync('sleep'); assert.equal(s.requests.filter(call => call.path.endsWith('/sleep')).at(-1).query.get('start_date'), new Date(NOW - 7*86400000).toISOString().slice(0,10));
});
test('repeated next tokens, malformed rows and cross-metric cursor reuse fail without committing partial data', async t => {
  const s = await setup(t, {}, (call, normal) => call.path.endsWith('/sleep') ? { data: [{ id: 'one' }], next_token: 'same' } : normal()); await s.link();
  const result = await s.sync('sleep'); assert.equal(result.at(-1).code, 'protocol');
  const credential = await s.store.invoke('getCredential', { id: auth.accountId, generation: (await s.store.invoke('getAccount', { id: auth.accountId })).generation });
  const ctx = { credential, target: { ...target(), providerUserId: 'oura-user' }, nowMs: NOW, request: async () => ({ data: { data: [], next_token: null } }) };
  await assert.rejects(s.provider.fetchPage({ ...ctx, metric: 'sleep', cursor: { v: 1, tag: 'wrong', subject: 'oura-user' } }), CloudError);
});
test('heart-rate sample identities include source, preserve corrections and reject timezone-free timestamps', async t => {
  let bpm = 60;
  const s = await setup(t, {}, (call, normal) => call.path.endsWith('/heartrate') ? { data: [{ timestamp: '2026-10-21T07:00:00Z', bpm, source: 'awake' }, { timestamp: '2026-10-21T09:00:00+02:00', bpm: 55, source: 'sleep' }], next_token: null } : normal());
  await s.link(); await s.sync('heart-rate'); assert.equal((await s.read('heart-rate')).length, 2); s.clock.now += 1000; bpm = 62; await s.sync('heart-rate'); assert.equal((await s.read('heart-rate')).length, 2); assert.ok((await s.read('heart-rate')).some(row => row.data.bpm === 62));
  const bad = await setup(t, {}, (call, normal) => call.path.endsWith('/heartrate') ? { data: [{ timestamp: '2026-10-21T07:00:00', bpm: 60 }], next_token: null } : normal()); await bad.link(); assert.equal((await bad.sync('heart-rate'))[0].code, 'protocol');
});
test('refresh rotates once, persists new credentials before identity verification and never changes subject', async t => {
  const s = await setup(t, {}, (call, normal) => call.path === '/oauth/token' ? token({ access_token: call.params.get('grant_type') === 'refresh_token' ? 'rotated-access' : 'synthetic-access', refresh_token: 'rotated-refresh', expires_in: 60 }) : normal());
  await s.link(); s.clock.now += 31000; assert.equal((await s.sync('sleep'))[0].code, 'ok');
  const calls = s.requests.filter(call => call.path === '/oauth/token'); assert.equal(calls.length, 2); assert.equal(calls[1].params.get('refresh_token'), 'rotated-refresh'); assert.ok(s.requests.some(call => call.path.endsWith('/sleep') && call.headers.get('authorization') === 'Bearer rotated-access'));
});
test('webhook signature covers original bytes; tampering, stale/future times and unsupported types are rejected', async t => {
  const s = await setup(t); await s.link();
  const event = webhook({}, undefined, '{ "event_type":"update", "data_type":"sleep", "object_id":"old-sleep", "event_time":"2026-10-21T11:59:59Z", "user_id":"oura-user" }');
  assert.deepEqual(await s.engine.ingestWebhook('oura', event), { duplicate: false, queued: 1 }); assert.deepEqual(await s.engine.ingestWebhook('oura', event), { duplicate: true, queued: 0 });
  await assert.rejects(s.engine.ingestWebhook('oura', { ...event, body: Buffer.concat([event.body, Buffer.from(' ')]) }), { code: 'forbidden' });
  for (const value of [webhook({}, String((NOW - 4000000)/1000)), webhook({}, String((NOW + 400000)/1000)), webhook({ data_type: 'unknown' })]) await assert.rejects(s.engine.ingestWebhook('oura', value), CloudError);
  assert.equal((await s.read('events-sleep')).length, 1); assert.equal((await s.read('events-sleep'))[0].data.object_id, 'old-sleep');
});
test('webhooks read an old exact object without a history scan and deletes create tombstones without HTTP', async t => {
  const s = await setup(t); await s.link(); const count = s.requests.length;
  await s.engine.ingestWebhook('oura', webhook()); assert.ok((await s.engine.runDue()).every(job => job.code === 'ok')); assert.equal(s.requests.length, count + 1); assert.equal(s.requests.at(-1).path, '/v2/usercollection/sleep/old-sleep');
  await s.engine.ingestWebhook('oura', webhook({ event_type: 'delete', event_time: new Date(NOW).toISOString() })); await s.engine.runDue(); assert.equal(s.requests.length, count+1); assert.equal((await s.read('sleep'))[0].deleted, true);
  // Older update arriving after deletion must not resurrect it, including after processing the delete.
  await s.engine.ingestWebhook('oura', webhook({ event_type: 'update', event_time: new Date(NOW - 2000).toISOString() })); await s.engine.runDue(); assert.equal(s.requests.length, count+1); assert.equal((await s.read('sleep'))[0].deleted, true);
});
test('a delete arriving during a targeted fetch fences the stale response and drains to a tombstone', async t => {
  const entered = defer(), release = defer();
  const s = await setup(t, {}, async (call, normal) => { if (call.path.endsWith('/old-sleep')) { entered.resolve(); await release.promise; } return normal(); }); await s.link();
  await s.engine.ingestWebhook('oura', webhook()); const running = s.engine.runDue({ maxJobs: 1 }); await entered.promise;
  await s.engine.ingestWebhook('oura', webhook({ event_type: 'delete', event_time: new Date(NOW).toISOString() })); release.resolve(); await running;
  assert.equal((await s.read('sleep')).length, 0); await s.engine.runDue(); assert.equal((await s.read('sleep'))[0].deleted, true);
});
test('a history response in flight cannot resurrect an authenticated delete', async t => {
  const entered = defer(), release = defer();
  const s = await setup(t, {}, async (call, normal) => { if (call.path.endsWith('/sleep')) { entered.resolve(); await release.promise; return { data: [{ id: 'old-sleep', day: '2026-10-21' }], next_token: null }; } return normal(); }); await s.link();
  await s.engine.enqueue({ ...auth, metric: 'sleep' }); const running = s.engine.runDue({ maxJobs: 1 }); await entered.promise;
  await s.engine.ingestWebhook('oura', webhook({ event_type: 'delete' })); release.resolve(); await running; assert.equal((await s.read('sleep')).length, 0);
  await s.engine.runDue(); assert.equal((await s.read('sleep'))[0].deleted, true); assert.equal(s.requests.filter(call => call.path.endsWith('/sleep')).length, 1);
});
test('404 on a newly announced object retries without treating absence as a deletion; 429 defers durably', async t => {
  let fail = true;
  const s = await setup(t, {}, (call, normal) => call.path.endsWith('/old-sleep') && fail ? new Response('{}', { status: 404 }) : normal()); await s.link(); await s.engine.ingestWebhook('oura', webhook());
  assert.equal((await s.engine.runDue())[0].code, 'transient'); assert.equal((await s.read('sleep')).length, 0); fail = false; s.clock.now += 1000; assert.equal((await s.engine.runDue())[0].code, 'ok');
  const limited = await setup(t, {}, (call, normal) => call.path.endsWith('/sleep') ? new Response('{}', { status: 429, headers: { 'retry-after': '120', 'x-ratelimit-tier': 'application' } }) : normal()); await limited.link(); assert.equal((await limited.sync('sleep'))[0].code, 'rate-limited'); assert.equal((await limited.engine.runDue()).length, 0); assert.ok(limited.events.some(event => event.upstreamStatus === 429));
});
test('webhook logs and object targets obey per-metric host policy and scopes', async t => {
  const s = await setup(t, {}, undefined, { authorize({ action, metric }) { if (action === 'sync' && ['sleep','events-sleep'].includes(metric)) throw Error('withdrawn'); } }); await s.link();
  assert.deepEqual(await s.engine.ingestWebhook('oura', webhook()), { duplicate: false, queued: 0 }); assert.equal((await s.read('events-sleep')).length, 0); assert.equal((await s.engine.runDue()).length, 0);
  const partial = await setup(t, {}, (call, normal) => call.path === '/oauth/token' ? token({ scope: 'tag' }) : normal()); await partial.link(); assert.equal((await partial.engine.ingestWebhook('oura', webhook())).queued, 0);
});
test('VO2 webhook uses its lowercase event name but the documented case-sensitive read route', async t => {
  const s = await setup(t); await s.link(); await s.engine.ingestWebhook('oura', webhook({ data_type: 'vo2_max', object_id: 'vo2-old' })); assert.equal((await s.engine.runDue())[0].code, 'ok'); assert.equal(s.requests.at(-1).path, '/v2/usercollection/vO2_max/vo2-old');
});
test('notification queue and dedup/log writes roll back together at capacity', async t => {
  const s = await setup(t, {}, undefined, {}, { maxJobs: 1 }); await s.link(); await s.engine.ingestWebhook('oura', webhook());
  await assert.rejects(s.engine.ingestWebhook('oura', webhook({ object_id: 'other-old' })), { code: 'capacity' });
  assert.equal((await s.store.invoke('stats', {})).events, 1); assert.equal((await s.read('events-sleep')).length, 1);
});
test('subscription helper implements all six CRUD/renew routes and validates input before HTTP', async () => {
  const calls = [], c = createOuraSubscriptionClient({ clientId: 'app', clientSecret: SECRET, request: async input => { calls.push(input); return { data: input.method === 'DELETE' ? null : { id: 'sub' } }; } });
  const input = { verificationToken: 'independent-verification-token-12345', callbackUrl: 'https://host.example/oura', dataType: 'sleep', eventType: 'update' };
  await c.list(); await c.get('sub'); await c.create(input); await c.update('sub', { verificationToken: input.verificationToken, eventType: 'delete' }); await c.renew('sub'); assert.equal(await c.delete('sub'), null);
  assert.deepEqual(calls.map(call => call.method), ['GET','GET','POST','PUT','PUT','DELETE']); assert.equal(calls[4].url, 'https://api.ouraring.com/v2/webhook/subscription/renew/sub'); assert.equal(calls[0].headers['x-client-secret'], SECRET);
  assert.equal(JSON.parse(calls[2].body).verification_token, input.verificationToken);
  for (const bad of [{ ...input, dataType: 'heartrate' }, { ...input, callbackUrl: 'https://host.example/oura?token=secret' }, { ...input, eventType: 'erase' }]) assert.throws(() => c.create(bad), CloudError);
});
test('challenge helper verifies the independent token and bounds challenge input', async () => {
  const secret = 'independent-verification-token-12345'; assert.deepEqual(await answerOuraWebhookChallenge(secret, secret, 'challenge-A'), { challenge: 'challenge-A' });
  await assert.rejects(answerOuraWebhookChallenge(secret, 'wrong', 'challenge-A'), { code: 'forbidden' }); await assert.rejects(answerOuraWebhookChallenge(secret, secret, 'x'.repeat(4097)), CloudError);
});
test('explicit data client covers date/series/all parameters, by-ID reads, both latest samples and invalid inputs', async () => {
  const calls = [], request = async input => { calls.push(input); return { data: { future: 'retained' }, headers: {} }; };
  const client = createOuraDataClient({ request, accessToken: 'synthetic' });
  assert.deepEqual(await client.list('sleep', { start: '2026-01-01', end: '2026-02-01', nextToken: 'opaque+/=', fields: ['id','hrv'] }), { future: 'retained' });
  await client.list('heart-rate', { start: '2026-01-01T00:00:00+05:30', end: '2026-01-02T00:00:00Z' }); await client.list('ring-configuration'); await client.get('vo2-max', 'old-id'); await client.latest('heart-rate'); await client.latest('ring-battery'); await client.personalInfo();
  assert.equal(new URL(calls[0].url).searchParams.get('fields'), 'id,hrv'); assert.equal(new URL(calls[0].url).searchParams.get('next_token'), 'opaque+/='); assert.equal(new URL(calls[1].url).searchParams.get('start_datetime'), '2026-01-01T00:00:00+05:30'); assert.equal(new URL(calls[3].url).pathname, '/v2/usercollection/vO2_max/old-id'); assert.equal(new URL(calls[4].url).searchParams.get('latest'), 'true');
  assert.equal(calls[0].numericMode, 'lossless-integers');
  for (const fn of [() => client.list('constructor'), () => client.list('sleep',{ start:'2026-99-01' }), () => client.list('sleep',{start:'2026-02-01',end:'2026-01-01'}), () => client.list('ring-configuration',{start:'2026-01-01'}), () => client.latest('sleep'), () => client.get('heart-rate','id'), () => client.get('sleep','../escape')]) assert.throws(fn, CloudError);
  const sandbox = createOuraDataClient({ request, sandbox: true }); await sandbox.get('sleep','generated-id'); assert.ok(calls.at(-1).url.includes('/sandbox/')); assert.equal(calls.at(-1).headers.authorization, 'Bearer health-codec-public-sandbox'); assert.throws(() => sandbox.personalInfo(), CloudError);
  assert.throws(() => createOuraDataClient({ request, sandbox: true, accessToken: 'real-looking' }), CloudError);
});
test('public sandbox is segregated from OAuth/production and uses only a fixed synthetic placeholder', async t => {
  const provider = createOuraSandboxProvider({ historyStartMs: NOW - 3600000 }), store = await createNodeCloudStore({ path: ':memory:', encryptionKey: randomBytes(32) });
  const engine = createCloudEngine({ providers: [provider], store, clock: () => NOW, authorize() {}, fetch: async (url, init) => { assert.ok(new URL(url).pathname.startsWith('/v2/sandbox/usercollection/')); assert.equal(new Headers(init.headers).get('authorization'), 'Bearer health-codec-public-sandbox'); return new Response(JSON.stringify({ data: [{ id: 'generated-A', score: 77 }], next_token: null })); } });
  t.after(async () => { await engine.stop(); await store.close(); });
  const binding = { ...target('generated-account'), providerId: 'oura-sandbox', environment: 'sandbox' };
  await engine.link({ principalId: 'owner', target: binding, credential: { kind: 'api-key', accessToken: 'public-synthetic', scopes: ['sandbox'] } }); await engine.enqueue({ principalId: 'owner', accountId: binding.id, metric: 'sleep' }); assert.equal((await engine.runDue())[0].code, 'ok'); assert.equal((await engine.read({ principalId: 'owner', accountId: binding.id, metric: 'sleep' })).records[0].source.environment, 'sandbox');
  await assert.rejects(engine.link({ principalId: 'owner', target: { ...binding, id: 'bad', environment: 'production' }, credential: { kind: 'api-key', accessToken: 'public-synthetic', scopes: ['sandbox'] } }), { code: 'forbidden' });
});
test('object work, history checkpoint and processed deletion watermark survive an actual worker restart', async t => {
  const base = fileURLToPath(new URL('../.temp/', import.meta.url)); await mkdir(base, { recursive: true }); const folder = await mkdtemp(join(base, 'oura-')), path = join(folder, 'synthetic.sqlite'), key = randomBytes(32);
  t.after(async () => { assert.ok(resolve(folder).startsWith(resolve(base) + '\\') || resolve(folder).startsWith(resolve(base) + '/')); for (const suffix of ['', '-wal', '-shm']) await rm(path + suffix, { force: true }); await rmdir(folder); });
  const s = await setup(t, {}, undefined, {}, { path, encryptionKey: key }); await s.link(); await s.sync('sleep'); await s.engine.ingestWebhook('oura', webhook({ object_id: 'sleep-A', event_type: 'delete' })); await s.engine.stop(); await s.store.close();
  const next = await setup(t, {}, undefined, {}, { path, encryptionKey: key }); next.clock.now += 1000; assert.equal((await next.engine.runDue())[0].code, 'ok'); assert.equal((await next.read('sleep'))[0].deleted, true);
  await next.engine.ingestWebhook('oura', webhook({ object_id: 'sleep-A', event_time: new Date(NOW - 10000).toISOString() })); assert.equal((await next.engine.runDue()).length, 0);
  await next.engine.stop(); await next.store.close();
});
