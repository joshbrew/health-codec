import test from 'node:test';
import assert from 'node:assert/strict';
import { xiaomiHealthDevice } from '../dist/local/xiaomi.js';
import { createHealthApi } from '../dist/api/index.js';
import { xiaomiFixture } from './xiaomi-fixture.mjs';
const q = { fromTimeMs: 0, toTimeMs: 3000 };
const handle = (f, records = { sleep: 'sleep', heartRate: 'heartRate' }) => createHealthApi({ band: xiaomiHealthDevice({ ...f.options, records }) }).device('band');

test('inert construction requires explicit observed publisher/types and rejects cloud/accessor configuration', () => {
  const f = xiaomiFixture();handle(f);assert.equal(f.calls.length, 0);
  for (const extra of [{ originAppIds: [] }, { provider: 'cloud' }, { records: {} }, { records: { ppg: 'heartRate' } }, { records: { sleep: 'steps' } }, { records: { hrv: 'hrvSdnn' } }, { apiKey: 'not-accepted' }]) assert.throws(() => xiaomiHealthDevice({ ...f.options, records: { sleep: 'sleep' }, ...extra }));
  let read = false;const records = {};Object.defineProperty(records, 'sleep', { enumerable: true, get() { read = true;return 'sleep'; } });
  assert.throws(() => xiaomiHealthDevice({ ...f.options, records }));assert.equal(read, false);assert.equal(f.calls.length, 0);
});
test('only configured getters exist; setup reads no records and snapshots the host mapping', async () => {
  const f = xiaomiFixture(), records = { steps: 'steps' }, definition = xiaomiHealthDevice({ ...f.options, records });records.steps = 'heartRate';
  assert.equal('getHrv' in definition, false);assert.equal('getSleep' in definition, false);
  const d = createHealthApi({ band: definition }).device('band');await d.start({});
  assert.deepEqual(f.calls.map(c => c[0]), ['availability', 'access']);assert.deepEqual(f.calls[1][1].metrics, ['steps']);
  const p = (await d.getProfile()).data.profile;assert.equal(p.mapping, 'host-observed-native-types');assert.equal(p.records.steps, 'steps');assert.equal(Object.isFrozen(p.records), true);assert.equal(p.deviceIdentity, 'publisher-only');
  await d.disconnect();assert.equal(d.api.closed, true);
});
test('native sleep/series/quantity pages preserve zeros, repeated times, source clocks and canonical cursor', async () => {
  for (const provider of ['health-connect', 'healthkit']) {
    const f = xiaomiFixture(provider), d = handle(f, { sleep: 'sleep', heartRate: 'heartRate', steps: 'steps', oxygenSaturation: 'bloodOxygen', weight: 'bodyMass', bodyComposition: 'bodyFat', respiration: 'respiratoryRate' });await d.start({});
    for (const method of ['getSleep', 'getHeartRate', 'getSteps', 'getOxygenSaturation', 'getWeight', 'getBodyComposition', 'getRespiration']) {
      const r = await d[method](q);assert.equal(r.status, 'ok');assert.equal(Object.values(r.data)[0], r.raw);assert.equal(r.raw.nextCursor.version, 2);assert.deepEqual(r.raw.originAppIds, ['observed.mifitness.publisher']);
      const record = r.raw.changes[0].record;assert.equal(record.startTimeMs, 0);assert.equal(record.startZoneOffsetSeconds, -3600);assert.equal(record.source.deviceId, 'phone-store');assert.equal(record.origin.model, 'unverified-native-metadata');
    }
    const hr = (await d.getHeartRate(q)).raw.changes[0].record;assert.deepEqual([...hr.timestampsMs], [0, 0]);assert.deepEqual([...hr.values], [0, 65]);
    await d.disconnect();
  }
});
test('observed HRV and temperature types retain provider statistics and skin delta shape', async () => {
  for (const provider of ['health-connect', 'healthkit']) {
    const f = xiaomiFixture(provider), hrv = provider === 'healthkit' ? 'hrvSdnn' : 'hrvRmssd', temperature = provider === 'healthkit' ? 'bodyTemperature' : 'skinTemperature', d = handle(f, { hrv, temperature });await d.start({});
    const h = await d.getHrv(q);assert.equal(h.raw.metric, hrv);assert.equal(h.raw.changes[0].record.value, 31.25);assert.equal(h.raw.changes[0].record.unit, 'ms');
    const t = await d.getTemperature(q);assert.equal(t.raw.metric, temperature);
    if (provider === 'health-connect') { assert.deepEqual([...t.raw.changes[0].record.deltasCelsius], [0, -0.25]);assert.equal('baselineCelsius' in t.raw.changes[0].record, false); }
    else assert.equal(t.raw.changes[0].record.value, 0);
    await d.disconnect();
  }
});
test('exercise and energy are distinct explicit routes without automatic aggregation or raw waveform inference', async () => {
  const f = xiaomiFixture(), d = handle(f, { activity: 'exercise' });await d.start({});
  const r = await d.getActivity(q);assert.equal(r.raw.metric, 'exercise');assert.equal(r.raw.changes[0].record.laps[0].lengthMeters, 0);assert.equal(r.raw.changes[0].record.routeState, 'not-requested');await d.disconnect();
  assert.throws(() => xiaomiHealthDevice({ ...xiaomiFixture('healthkit').options, records: { activity: 'totalEnergy' } }));
});
test('unconfigured setup metrics and provider-incompatible mappings fail before native work', async () => {
  for (const input of [{ metrics: ['bloodOxygen'] }, { metrics: [] }, { requestPermissions: 'yes' }, { originAppIds: ['other'] }]) {
    const f = xiaomiFixture(), d = handle(f, { steps: 'steps' });await assert.rejects(d.start(input));assert.equal(f.calls.length, 0);
  }
  const f = xiaomiFixture('healthkit');for (const records of [{ hrv: 'hrvRmssd' }, { temperature: 'skinTemperature' }]) assert.throws(() => xiaomiHealthDevice({ ...f.options, records }));assert.equal(f.calls.length, 0);
});
test('unsupported origin filtering requires a bridge update before any permission prompt or data access', async () => {
  const f = xiaomiFixture();f.bridge.availability = async () => ({ provider: 'health-connect', platform: 'android', availability: 'available', metrics: ['sleep'] });
  const d = handle(f, { sleep: 'sleep' });const r = await d.setup({ requestPermissions: true });assert.equal(r.status, 'action-required');assert.equal(f.calls.length, 0);await d.disconnect();
});
test('permission prompts remain explicit and Apple read access remains unknown', async () => {
  const f = xiaomiFixture('healthkit'), d = handle(f, { steps: 'steps' });const setup = await d.setup({ requestPermissions: true });assert.equal(setup.status, 'ready');assert.equal(setup.session.permissions.readAccess.steps, 'unknown');assert.equal(f.calls.filter(c => c[0] === 'prompt').length, 1);await d.disconnect();
});
test('native updates/deletions stay available on api and a cursor cannot broaden publisher scope', async () => {
  const f = xiaomiFixture(), d = handle(f, { steps: 'steps' });await d.start({});const page = (await d.getSteps(q)).raw;
  const changes = await d.api.beginChanges('steps');const next = await d.api.changesPage({ metric: 'steps', cursor: changes });assert.equal(next.changes[0].type, 'delete');assert.equal(next.changes[0].id, 'sdk-record');
  const g = xiaomiFixture(), other = createHealthApi({ band: xiaomiHealthDevice({ ...g.options, originAppIds: ['different.observed.publisher'], records: { steps: 'steps' } }) }).device('band');await other.start({});
  assert.equal((await other.getSteps({ ...q, cursor: page.nextCursor })).status, 'source-error');assert.equal(g.calls.some(c => c[0] === 'history'), false);await d.disconnect();await other.disconnect();
});
test('out-of-scope native data rejects the complete page and does not expose its next cursor', async () => {
  const f = xiaomiFixture();f.bridge.readHistory = async request => ({ provider: 'health-connect', originAppIds: request.originAppIds, changes: [{ type: 'upsert', record: { ...f.record('steps'), origin: { appId: 'other.publisher' } } }], hasMore: true, nextToken: 'rejected' });
  const d = handle(f, { steps: 'steps' });await d.start({});const r = await d.getSteps(q);assert.equal(r.status, 'source-error');assert.equal(r.raw, undefined);await d.disconnect();
});
test('disconnect cancels pending native work and fences a late response', async () => {
  const f = xiaomiFixture();let finish;
  f.bridge.readHistory = request => { f.calls.push(['history', request]);return new Promise(resolve => { finish = () => resolve({ provider: 'health-connect', originAppIds: request.originAppIds, changes: [], hasMore: false }); }); };
  const d = handle(f, { steps: 'steps' });await d.start({});const pending = d.getSteps(q);await new Promise(resolve => setTimeout(resolve, 0));await d.disconnect();
  assert.equal((await pending).status, 'closed');assert.equal(f.calls.some(c => c[0] === 'cancel'), true);finish();
});
