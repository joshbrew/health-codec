import assert from 'node:assert/strict';
import test from 'node:test';
import { createHmac, randomBytes } from 'node:crypto';
import { createCloudEngine, CloudError } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';
import { createWithingsProvider, decodeWithingsRawPacket, withingsFields, withingsNotificationCategories } from 'health-codec/cloud/withings';

const NOW = Date.UTC(2026, 9, 21, 12), SECRET = 'synthetic-client-secret-not-a-real-key';
const notification = { secret: 'synthetic-independent-notification-secret-1234', callbackUrl: 'https://host.example/withings/events', categories: [1,16,44,46,50,51,52,54,55,58,60,61,62,63,98,99,100] };
const allScopes = ['user.info','user.metrics','user.activity','user.sleepevents','user.data'];
const target = (id = 'withings-account') => ({ id, providerId: 'withings', ownerId: 'owner', targetUserId: 'participant', environment: 'production' });
const auth = { principalId: 'owner', accountId: 'withings-account' };
function options(extra = {}) { return { clientId: 'fixture-client', clientSecret: SECRET, redirectUri: 'https://host.example/oauth/withings', historyStartMs: NOW - 3600000, scopes: allScopes, rate: { app: [{ limit: 10000, windowMs: 60000 }] }, ...extra }; }
function response(path, params) {
  if (path === '/v2/oauth2') return { status: 0, body: { userid: 12345, access_token: `synthetic-access-${params.get('grant_type')}`, refresh_token: 'synthetic-rotated-refresh', expires_in: 10800, scope: allScopes.join(','), token_type: 'Bearer', csrf_token: 'synthetic-csrf' } };
  if (path === '/v2/signature') return { status: 0, body: { nonce: 'synthetic-nonce' } };
  if (path === '/measure') return { status: 0, body: { updatetime: 1792584000, timezone: 'Asia/Kolkata', measuregrps: [{ grpid: '9007199254740997', date: 1792580400, modified: 1792584000, category: Number(params.get('category')), attrib: 3, deviceid: 'device-A', measures: [{ type: 1, value: 70500, unit: -3, position: 7 }, { type: 248, value: 42, unit: -2 }], future_status: { retained: true } }], more: 0 } };
  if (path === '/v2/user' && params.get('action') === 'getdevice') return { status: 0, body: { devices: [{ deviceid: 'device-A', hash_deviceid: 'device-A', model_id: 93, battery: 'medium', fw: 'fixture-2561', timezone: 'Asia/Kolkata', last_session_date: 1792580400 }] } };
  if (path === '/v2/user' && params.get('action') === 'getgoals') return { status: 0, body: { goals: { steps: 7000, sleep: 28800, weight: { value: 70000, unit: -3 } } } };
  if (path === '/v2/user') return { status: 0, body: { user: { timezone: 'Asia/Kolkata', shortname: 'SYN' } } };
  if (path === '/v2/measure' && params.get('action') === 'getactivity') return { status: 0, body: { activities: [{ date: '2026-10-21', timezone: 'Asia/Kolkata', steps: 6500, hr_zone_3: 15, is_tracker: false, brand: 18, modified: 1792584000 }] } };
  if (path === '/v2/measure' && params.get('action') === 'getworkouts') return { status: 0, body: { series: [{ id: 500, startdate: 1792580400, enddate: 1792584000, data: { core_body_temperature_status: 'usual', manual_distance: 0, strokes: 4 } }], more: false } };
  if (path === '/v2/measure') return { status: 0, body: { series: { '1792580400': { rmssd: 22.5, sdnn1: 17, hrv_quality: 80, spo2_auto: 97, chest_movement_rate: 12, deviceid: 'device-A' } } } };
  if (path === '/v2/sleep' && params.get('action') === 'get') return { status: 0, body: { model: 32, series: [{ startdate: 1792580400, enddate: 1792584000, state: 15, rmssd: { '1792580460': 21 }, sdnn_1: { '1792580460': 18 }, hrv_quality: { '1792580460': 70 } }] } };
  if (path === '/v2/sleep') return { status: 0, body: { series: [{ id: 44, startdate: 1792580400, enddate: 1792584000, date: '2026-10-21', timezone: 'Asia/Kolkata', data: { total_sleep_time: 3600, night_events: { '4': [200,400] }, withings_index: 3, core_body_temperature_status: 'usual' } }], more: false } };
  if (path === '/v2/heart' && params.get('action') === 'list') return { status: 0, body: { series: [{ ecg: { signalid: 101, afib: 2 }, stetho: { signalid: 201 }, timestamp: 1792580400, modified: 1792584000, deviceid: 'device-A' }], more: false } };
  if (path === '/v2/heart') return { status: 0, body: { signal: [-12,0,12], sampling_frequency: 300, wearposition: 1, heart_rate: { is_deleted: false }, filtered: [0,1], intervals: { future: 'retained' } } };
  if (path === '/v2/stetho' && params.get('action') === 'list') return { status: 0, body: { series: [{ signalid: 201, timestamp: 1792580400, timezone: 'Asia/Kolkata', hash_deviceid: 'device-A' }], more: false } };
  if (path === '/v2/stetho') return { status: 0, body: { signal: [-100,0,100], frequency: 4000, format: 2, channel: 1, resolution: 16, size: 6, model: 71, position: 15 } };
  if (path === '/v2/device') return { status: 0, body: { features: [{ feature_name: 'esc', active: false }] } };
  if (path === '/v2/answers') return { status: 0, body: { answers: [{ surveyid: 7, grpid: 500, timestamp: 1792580400, answers: [{ question: 1, answer: 0 }] }] } };
  if (path === '/v2/survey') return params.get('action') === 'list' ? { status: 0, body: { surveys: [{ id: 7, name: 'Synthetic questionnaire' }], more: false } } : { status: 0, body: { survey: { id: params.get('surveyid'), title: 'Synthetic questionnaire', data: { question: 'fixture' } } } };
  if (path === '/v2/rawdata') return { status: 0, body: { rawdata: [{ hash_deviceid: 'device-A', type: Number(params.get('rawdata_type')), format_version: 2, firmware_version: 2561, sensor_name: 'fixture', data: { id: [1,2], timestamp: [1792580400,1792580400], ppg_green: [100,101], agc_green_adc_range: [3,3], agc_green_current_ua: [27000,27000], acc_x: [2,3] } }], more: false } };
  if (path === '/notify') return params.get('action') === 'list' ? { status: 0, body: { profiles: [{ appli: 1, callbackurl: `${notification.callbackUrl}?token=${notification.secret}`, comment: 'fixture' }] } } : params.get('action') === 'get' ? { status: 0, body: { appli: Number(params.get('appli')), callbackurl: params.get('callbackurl'), comment: 'fixture' } } : { status: 0, body: {} };
  throw Error(`Unexpected fixture route: ${path}`);
}
async function setup(t, extra = {}, route, engineOptions = {}) {
  const config = options(extra), provider = createWithingsProvider(config), requests = [], clock = { now: NOW };
  const store = await createNodeCloudStore({ path: ':memory:', encryptionKey: randomBytes(32) });
  const engine = createCloudEngine({ providers: [provider], store, clock: () => clock.now, random: () => 0, authorize({ principalId, target }) { if (target.ownerId !== 'owner' || principalId !== undefined && principalId !== 'owner') throw Error('denied'); }, fetch: async (url, init) => {
    const parsed = new URL(url); assert.equal(parsed.origin, 'https://wbsapi.withings.net'); assert.equal(init.method, 'POST');
    const params = new URLSearchParams(init.body), call = { path: parsed.pathname, params, headers: new Headers(init.headers) }; requests.push(call);
    const result = route ? await route(call, () => response(call.path, params), clock) : response(call.path, params);
    // Raw numeric ID deliberately exceeds Number.MAX_SAFE_INTEGER, independent of JSON stringify.
    const wire = typeof result === 'string' ? result : JSON.stringify(result).replaceAll('"9007199254740997"', '9007199254740997');
    return new Response(wire, { headers: { 'content-type': 'application/json' } });
  }, ...engineOptions });
  t.after(async () => { await engine.stop(); await store.close(); });
  async function link(binding = target()) {
    const url = new URL((await engine.beginAuthorization({ principalId: 'owner', target: binding })).authorizationUrl);
    return engine.completeAuthorization({ principalId: 'owner', providerId: 'withings', state: url.searchParams.get('state'), code: 'synthetic-code' });
  }
  return { config, provider, engine, store, requests, clock, link, async sync(metric) { await engine.enqueue({ ...auth, metric }); return engine.runDue(); }, async read(metric) { return (await engine.read({ ...auth, metric })).records; } };
}

test('Withings OAuth uses exact comma scopes/demo mode, binds the token-response user, and never exposes metadata in status', async t => {
  const s = await setup(t, { demo: true });
  const flow = new URL((await s.engine.beginAuthorization({ principalId: 'owner', target: target() })).authorizationUrl);
  assert.equal(flow.origin, 'https://account.withings.com'); assert.equal(flow.searchParams.get('scope'), allScopes.join(',')); assert.equal(flow.searchParams.get('mode'), 'demo'); assert.equal(flow.searchParams.has('code_challenge'), false);
  const account = await s.link(); assert.equal(account.providerUserId, '12345');
  const status = await s.engine.status(auth); assert.equal(JSON.stringify(status).includes('synthetic-csrf'), false);
  assert.equal(s.requests[0].params.get('client_secret'), SECRET); assert.equal(s.requests[0].headers.has('authorization'), false);
  await assert.rejects(s.engine.link({ principalId: 'owner', target: target('fake'), credential: { kind: 'oauth2', accessToken: 'forged', scopes: allScopes, providerData: { userid: '999', binding: '0'.repeat(64) } } }), CloudError);
});

test('Withings nonce signatures match independent node crypto and every signed call obtains a new nonce', async t => {
  const s = await setup(t, { tokenAuth: 'signature', partner: { profile: true } }); await s.link(); await s.sync('profile');
  const signed = s.requests.filter(call => call.params.has('signature')); assert.equal(signed.length, 4);
  for (const call of signed) {
    const third = call.params.get('nonce') ?? call.params.get('timestamp'), message = [call.params.get('action'), 'fixture-client', third].join(',');
    assert.equal(call.params.get('signature'), createHmac('sha256', SECRET).update(message).digest('hex')); assert.equal(call.params.has('client_secret'), false);
  }
  assert.equal(s.requests.filter(call => call.path === '/v2/signature').length, 2);
  assert.equal((await s.read('profile'))[0].data.user.shortname, 'SYN');
});

test('large numeric IDs remain exact and measurement grouping/exponents/attributes/unknown fields are retained', async t => {
  const s = await setup(t); await s.link(); assert.equal((await s.sync('measurements'))[0].code, 'ok');
  const row = (await s.read('measurements'))[0]; assert.equal(row.data.record.grpid, '9007199254740997'); assert.deepEqual(row.data.record.measures[0], { type: 1, value: 70500, unit: -3, position: 7 });
  assert.equal(row.data.record.future_status.retained, true); assert.equal(row.data.meta.timezone, 'Asia/Kolkata'); assert.equal(row.source.providerUserId, '12345');
  const call = s.requests.at(-1); assert.equal(call.params.get('category'), '1'); assert.equal(call.params.has('meastype'), false);
  await s.sync('measurement-objectives'); assert.equal((await s.read('measurement-objectives'))[0].data.record.category, 2);
});

test('every public read branch retains all supplied fields and requests its full optional field set', async t => {
  const s = await setup(t); await s.link();
  for (const metric of ['devices','goals','daily-activity','intraday-activity','workouts','sleep-series','sleep-summary','heart-recordings','ecg-signals','stethoscope-recordings','stethoscope-signals','subscriptions']) {
    const result = await s.sync(metric); assert.ok(result.every(job => job.code === 'ok'), `${metric}: ${JSON.stringify(result)}`); assert.ok((await s.read(metric)).length > 0, metric);
  }
  assert.equal((await s.read('devices'))[0].data.devices[0].fw, 'fixture-2561'); assert.equal((await s.read('goals'))[0].data.goals.weight.unit, -3);
  assert.equal((await s.read('daily-activity'))[0].data.record.brand, 18); assert.equal((await s.read('intraday-activity'))[0].data.response.series['1792580400'].sdnn1, 17);
  assert.equal((await s.read('sleep-series'))[0].data.response.series[0].state, 15); assert.deepEqual((await s.read('sleep-summary'))[0].data.record.data.night_events['4'], [200,400]);
  assert.deepEqual((await s.read('ecg-signals'))[0].data.signal, [-12,0,12]); assert.equal((await s.read('ecg-signals'))[0].data.sampling_frequency, 300);
  assert.equal((await s.read('stethoscope-signals'))[0].data.frequency, 4000); assert.equal((await s.read('stethoscope-signals'))[0].data.resolution, 16);
  assert.equal(JSON.stringify(await s.read('subscriptions')).includes(notification.secret), false);
  for (const [action, name] of [['getactivity','activity'], ['getworkouts','workouts'], ['getsummary','sleepSummary']]) assert.equal(s.requests.find(call => call.params.get('action') === action).params.get('data_fields'), withingsFields[name].join(','));
  assert.equal(s.requests.find(call => call.path === '/v2/sleep' && call.params.get('action') === 'get').params.get('data_fields'), withingsFields.sleep.join(','));
  assert.equal(s.requests.find(call => call.params.get('action') === 'getintradayactivity').params.has('data_fields'), false);
});

test('permission subsets do not need the partner-only user-profile endpoint to verify identity', async t => {
  const s = await setup(t, { scopes: ['user.metrics'] }, call => call.path === '/v2/oauth2' ? { status: 0, body: { ...response(call.path,call.params).body, scope: 'user.metrics' } } : response(call.path,call.params));
  await s.link(); assert.equal((await s.sync('measurements'))[0].code, 'ok'); await assert.rejects(s.sync('daily-activity'), { code: 'forbidden' });
  assert.equal(s.requests.some(call => call.path === '/v2/user'), false);
  assert.equal((await s.sync('goals'))[0].code, 'ok');
});

test('backfill freezes each window/page and switches to overlapped lastupdate without incompatible date parameters', async t => {
  let page = 0;
  const s = await setup(t, { historyStartMs: NOW - 10 * 86400000 }, (call, fallback) => {
    if (call.path !== '/measure') return fallback(); const body = fallback().body; page++;
    return { status: 0, body: { ...body, more: page === 1 ? 1 : 0, ...(page === 1 ? { offset: 20 } : {}) } };
  }); await s.link(); await s.sync('measurements');
  const calls = s.requests.filter(call => call.path === '/measure'); assert.equal(calls.length, 3); assert.equal(calls[0].params.get('enddate'), calls[1].params.get('enddate')); assert.equal(calls[1].params.get('offset'), '20');
  s.clock.now += 60000; await s.sync('measurements'); const next = s.requests.at(-1).params;
  assert.equal(Number(next.get('lastupdate')), NOW / 1000 - 300); assert.equal(next.has('startdate'), false); assert.equal(next.has('enddate'), false);
});

test('intraday/sleep windows never exceed 24h and partial-window updates replace the same snapshot', async t => {
  const s = await setup(t, { historyStartMs: NOW - 25 * 3600000 }); await s.link(); await s.sync('intraday-activity');
  const before = await s.read('intraday-activity'); assert.equal(before.length, 2);
  const calls = s.requests.filter(call => call.params.get('action') === 'getintradayactivity'); assert.equal(calls.length, 2);
  for (const call of calls) assert.ok(Number(call.params.get('enddate')) - Number(call.params.get('startdate')) <= 86400);
  s.clock.now += 60000; await s.sync('intraday-activity'); assert.equal((await s.read('intraday-activity')).length, 2);
});

test('ECG detail batching resumes through more than 64 signals with bounded resumable batches', async t => {
  const s = await setup(t, {}, (call, fallback) => call.path === '/v2/heart' && call.params.get('action') === 'list' ? { status: 0, body: { series: Array.from({ length: 66 }, (_, n) => ({ ecg: { signalid: n + 1000 }, timestamp: 1792580400 })), more: false } } : fallback());
  await s.link(); await s.sync('ecg-signals'); await s.engine.runDue(); await s.engine.runDue();
  const rows = await s.read('ecg-signals'); assert.equal(rows.length, 66); assert.equal(new Set(rows.map(row => row.id)).size, 66);
  assert.equal(s.requests.filter(call => call.path === '/v2/heart' && call.params.get('action') === 'list').length, 2);
  assert.equal((await s.engine.status(auth)).jobs.length, 0);
});

test('nested heart-rate deletion status preserves the ECG signal and its original status fields', async t => {
  const s = await setup(t, {}, (call, fallback) => { const result = fallback(); if (call.path === '/v2/heart' && call.params.get('action') === 'get') result.body.heart_rate.is_deleted = true; return result; });
  await s.link(); await s.sync('ecg-signals'); const row = (await s.read('ecg-signals'))[0]; assert.equal(row.deleted, undefined); assert.equal(row.data.heart_rate.is_deleted, true); assert.deepEqual(row.data.signal, [-12,0,12]);
});

test('raw research preserves channels/AGC/firmware, respects selected linked devices and bounded windows', async t => {
  const s = await setup(t, { historyStartMs: NOW - 90000, partner: { rawDevicesByUser: { '12345': ['device-A'] } } }); await s.link();
  for (const metric of ['raw-ppg','raw-accelerometer']) { assert.ok((await s.sync(metric)).every(job => job.code === 'ok')); assert.equal((await s.read(metric)).length, 2); }
  const raw = (await s.read('raw-ppg'))[0].data.response.rawdata[0]; assert.deepEqual(raw.data.agc_green_current_ua, [27000,27000]); assert.equal(raw.firmware_version, 2561);
  for (const call of s.requests.filter(call => call.path === '/v2/rawdata')) { assert.equal(call.params.get('hash_deviceid'), 'device-A'); assert.ok(Number(call.params.get('enddate')) - Number(call.params.get('startdate')) <= 60); }
  assert.equal(s.requests.some(call => ['activate','deactivate','enablefeature','disablefeature'].includes(call.params.get('action'))), false);
  const other = await setup(t, { partner: { rawDevicesByUser: { '12345': ['not-linked'] } } }); await other.link(); assert.equal((await other.sync('raw-ppg'))[0].code, 'forbidden'); assert.equal(other.requests.some(call => call.path === '/v2/rawdata'), false);
});

test('partner answers, explicitly selected survey definitions and feature models use verified participant IDs', async t => {
  const s = await setup(t, { partner: { answers: true, surveyIds: ['7','8'], featureModels: [93,71] } }); await s.link();
  for (const metric of ['survey-answers','survey-catalog','survey-definitions','device-features']) { assert.ok((await s.sync(metric)).every(job => job.code === 'ok')); assert.ok((await s.read(metric)).length); }
  for (const call of s.requests.filter(call => ['/v2/answers','/v2/device'].includes(call.path))) assert.equal(call.params.get('userid'), '12345');
  assert.equal(s.requests.some(call => call.params.get('action') === 'listusers'), false);
  const defaults = createWithingsProvider(options()); for (const metric of ['profile','survey-answers','raw-ppg','device-features']) assert.equal(defaults.metrics[metric], undefined);
});

test('subscription creation/removal is explicit, per-category and stores no callback secret', async t => {
  const categories = [1,16,50], s = await setup(t, { notifications: { ...notification, categories } }); await s.link();
  assert.equal(s.requests.some(call => call.path === '/notify'), false);
  for (const metric of ['subscriptions-create','subscriptions-remove']) {
    assert.ok((await s.sync(metric)).every(job => job.code === 'ok')); assert.equal((await s.read(metric)).length, 3); assert.equal(JSON.stringify(await s.read(metric)).includes(notification.secret), false);
  }
  const calls = s.requests.filter(call => call.path === '/notify'); assert.equal(calls.length, 6);
  for (const call of calls) assert.equal(new URL(call.params.get('callbackurl')).searchParams.get('token'), notification.secret);
  assert.deepEqual(calls.slice(0,3).map(call => Number(call.params.get('appli'))), categories);
  assert.ok((await s.sync('subscriptions-detail')).every(job => job.code === 'ok')); assert.equal((await s.read('subscriptions-detail')).length, 3); assert.equal(JSON.stringify(await s.read('subscriptions-detail')).includes(notification.secret), false);
});

test('notification-only events are authenticated, retained exactly, deduplicated and routed by verified subject/scopes', async t => {
  const s = await setup(t, { notifications: { ...notification, categories: [50,55,46,1] } }); await s.link();
  const send = (body, token = notification.secret) => s.engine.ingestWebhook('withings', { headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-health-codec-withings-token': token }, body: Buffer.from(body) });
  await assert.rejects(send('userid=12345&appli=50&date=1792580400&deviceid=device-A', 'wrong'), { code: 'forbidden' });
  assert.deepEqual(await send('userid=12345&appli=50&date=1792580400&deviceid=device-A'), { duplicate: false, queued: 0 });
  assert.deepEqual(await send('deviceid=device-A&date=1792580400&appli=50&userid=12345'), { duplicate: true, queued: 0 });
  assert.equal((await s.read('events-sleep'))[0].data.date, '1792580400');
  await send('userid=12345&appli=55&date=1792580401&deviceid=device-A'); assert.equal((await s.read('events-metrics'))[0].data.appli, '55');
  await send('userid=99999&appli=50&date=1792580400'); assert.equal((await s.read('events-sleep')).length, 1);
  await assert.rejects(send('userid=12345&userid=999&appli=50'), { code: 'protocol' });
  await assert.rejects(send('userid=12345&appli=50&bad=%Z0'), { code: 'protocol' });
  await assert.rejects(send('userid=12345&appli=50&token=do-not-store'), { code: 'protocol' });
  assert.equal(withingsNotificationCategories[50].metrics.length, 0);
});

test('Withings body-level quota status gates all accounts and discards upstream error text', async t => {
  const events = [], s = await setup(t, {}, (call, fallback) => call.path === '/measure' ? { status: 601, error: 'SYNTHETIC_SECRET_TEXT' } : fallback(), { onEvent: event => events.push(event) }); await s.link();
  assert.equal((await s.sync('measurements'))[0].code, 'rate-limited'); const before = s.requests.length;
  await s.engine.enqueue({ ...auth, metric: 'daily-activity' }); assert.equal((await s.engine.runDue()).length, 0); assert.equal(s.requests.length, before); assert.equal(JSON.stringify(events).includes('SYNTHETIC_SECRET_TEXT'), false);
});

test('Withings token refresh retains issuer binding and rejects changed subjects before data calls', async t => {
  let tokens = 0;
  const s = await setup(t, {}, (call, fallback) => { const result = fallback(); if (call.path === '/v2/oauth2' && ++tokens > 1) result.body.userid = 54321; return result; });
  await s.link(); s.clock.now += 10800000; assert.equal((await s.sync('measurements'))[0].code, 'reauthorization-required'); assert.equal(s.requests.some(call => call.path === '/measure'), false);
  assert.equal((await s.engine.status(auth)).account.status, 'reauthorization-required');
});

test('Withings field overrides, cursor configuration binding and malformed pagination fail explicitly', async t => {
  const s = await setup(t, { fields: { sleep: ['hr','rr'] } }); await s.link(); await s.sync('sleep-series'); assert.equal(s.requests.at(-1).params.get('data_fields'), 'hr,rr');
  const broken = await setup(t, {}, (call, fallback) => call.path === '/measure' ? { status: 0, body: { ...fallback().body, more: 1, offset: 0 } } : fallback()); await broken.link(); assert.equal((await broken.sync('measurements'))[0].code, 'protocol'); assert.equal((await broken.read('measurements')).length, 0);
  const account = (await s.engine.status(auth)).account, credential = await s.store.invoke('getCredential', { id: account.id, generation: account.generation });
  const otherProvider = createWithingsProvider(options({ fields: { sleep: ['hr'] } }));
  const context = { target: account, credential, nowMs: NOW, signal: new AbortController().signal, request: async () => { throw Error('must not request'); }, deferRequestsUntil: async () => {}, metric: 'sleep-series', cursor: { v: 1, tag: 'wrong', subject: '12345', metric: 'sleep-series' } };
  await assert.rejects(otherProvider.fetchPage(context), { code: 'protocol' });
});

test('a fresh adapter instance verifies persisted credentials without in-memory token caches', async t => {
  const s = await setup(t); const account = await s.link(); const credential = await s.store.invoke('getCredential', { id: account.id, generation: account.generation });
  const fresh = createWithingsProvider(options()); const verified = await fresh.verify({ credential }); assert.equal(verified.providerUserId, '12345');
  await assert.rejects(fresh.verify({ credential: { ...credential, accessToken: 'tampered-token' } }), { code: 'reauthorization-required' });
});

test('raw format-2 decoding retains exact IDs, native channels and explicit physical conversions without fabricating timestamps', () => {
  const base = { format_version: 2, hash_deviceid: 'device', sensor_name: 'fixture', firmware_version: 2561 };
  const acc = { ...base, sensor_name: 'ADXL362_RAW', type: 1, data: { id: ['9007199254740997',2], timestamp: [100,100], acc_x: [500,-500], acc_y: [0,1], acc_z: [250,300], status: [0,7] } };
  const native = decodeWithingsRawPacket(acc); assert.deepEqual([...native.channels.acc_x.values], [500,-500]); assert.equal(native.channels.acc_x.unit, 'count'); assert.equal(native.ids[0], '9007199254740997'); assert.deepEqual([...native.timestampSeconds], [100,100]);
  const scaled = decodeWithingsRawPacket(acc, { units: 'physical' }); assert.deepEqual([...scaled.channels.acc_x.values], [1,-1]); assert.equal(scaled.channels.acc_x.unit, 'g'); assert.equal(scaled.nominalSampleRateHz, 24.824); assert.deepEqual(scaled.auxiliary.status, [0,7]);
  const ppg = { ...base, sensor_name: 'MAX8614X_PPG_AGC', type: 2, data: { id: [1], timestamp: [100], ppg_green: [100], ppg_ir: [200], ppg_red: [300], agc_green_adc_range: [3], agc_ir_adc_range: [2], agc_red_adc_range: [1], agc_green_current_ua: [27000] } };
  assert.equal(decodeWithingsRawPacket(ppg, { units: 'physical' }).channels.ppg_green.values[0], .00625);
  const text = { ...acc, data: JSON.stringify(acc.data).replace('"9007199254740997"', '9007199254740997') }; assert.equal(decodeWithingsRawPacket(text).ids[0], '9007199254740997');
  for (const malformed of [{ ...acc, format_version: 1 }, { ...acc, data: { ...acc.data, acc_x: [1] } }, { ...acc, data: { ...acc.data, timestamp: [NaN,2] } }, { ...acc, data: '{broken' }]) assert.throws(() => decodeWithingsRawPacket(malformed), { code: 'protocol' });
});

test('Withings status families fail explicitly without leaking error text or guessing empty data', async t => {
  for (const [status, expected] of [[214,'forbidden'], [522,'transient'], [2554,'provider-error'], [201,'provider-error']]) {
    const events = [], s = await setup(t, {}, (call, fallback) => call.path === '/measure' ? { status, error: 'SYNTHETIC_SECRET' } : fallback(), { onEvent: event => events.push(event) }); await s.link();
    assert.equal((await s.sync('measurements'))[0].code, expected); assert.equal((await s.read('measurements')).length, 0);
    assert.equal(events.find(event => event.type === 'sync-failed').upstreamStatus, status); assert.equal(JSON.stringify(events).includes('SYNTHETIC_SECRET'), false);
    assert.equal(events.find(event => event.type === 'sync-failed').metric, 'measurements');
  }
});
