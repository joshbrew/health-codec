import assert from 'node:assert/strict';
import test from 'node:test';
import androidWire from './fixtures/android-health-store.json';
import { createHealthKit, createHealthConnect, healthMetrics, healthRecordKey, supportedHealthMetrics, HealthCursorResetRequired, NativeHealthBusyError } from '../src/local/health/index';
import type { NativeHealthBridge, NativeHealthPage, HealthProvider, NativeHealthRecord, HistoryCursor, HealthMetric } from '../src/local/health/index';
const pause = <T = void>() => { let resolve!: (value: T) => void; const promise = new Promise<T>(done => { resolve = done; }); return { promise, resolve }; };
const quantity = (metric = 'heartRate', unit = 'bpm', changes: object = {}): NativeHealthRecord => ({ id: 'record-1', metric: metric as any, nativeType: 'NativeType', origin: { appId: 'com.example.sensor' }, kind: 'quantity', unit, value: 72, startTimeMs: 1000, endTimeMs: 1000, ...changes });
const page = (provider: HealthProvider, changes: NativeHealthPage['changes'] = [], extra: object = {}): NativeHealthPage => ({ provider, changes, hasMore: false, ...extra });
function setup(provider: HealthProvider = 'health-connect', overrides: Partial<NativeHealthBridge> = {}, limits: object = {}) {
  const calls: { method: string; input: any }[] = [], cancellations: any[] = [];
  const bridge: NativeHealthBridge = {
    async availability(input) { calls.push({ method: 'availability', input }); return { provider, platform: provider === 'healthkit' ? 'ios' : 'android', availability: 'available', metrics: supportedHealthMetrics(provider) }; },
    async readAccess(input) { calls.push({ method: 'readAccess', input }); return { provider, readAccess: Object.fromEntries(input.metrics.map(m => [m, provider === 'healthkit' ? 'unknown' : 'not-granted'])) }; },
    async requestReadAccess(input) { calls.push({ method: 'requestReadAccess', input }); return { provider, readAccess: Object.fromEntries(input.metrics.map(m => [m, provider === 'healthkit' ? 'unknown' : 'granted'])), promptCompleted: true }; },
    async readHistory(input) { calls.push({ method: 'readHistory', input }); return page(provider, [{ type: 'upsert', record: quantity() }]); },
    async beginChanges(input) { calls.push({ method: 'beginChanges', input }); return { provider, token: 'initial-token' }; },
    async readChanges(input) { calls.push({ method: 'readChanges', input }); return page(provider, [], { nextToken: 'next-token' }); },
    async cancel(input) { cancellations.push(input); }, ...overrides
  };
  const options = { targetUserId: 'p1', connectionId: 'session-1', deviceId: 'phone-1', bridge, ...limits };
  return { client: provider === 'healthkit' ? createHealthKit(options) : createHealthConnect(options), bridge, calls, cancellations, options };
}
const history = { metric: 'heartRate' as const, fromTimeMs: 0, toTimeMs: 2000 };

test('Android SDK emulator wire fixtures normalize every supported metric through the JavaScript client', async () => {
  assert.ok(androidWire.pages.every(item => supportedHealthMetrics('health-connect').includes(item.metric as HealthMetric)));
  const quantities: Record<string, number> = { restingHeartRate: 60, steps: 100, activeEnergy: 12.5, bodyMass: 71, bloodOxygen: 98.5, respiratoryRate: 14.5, hrvRmssd: 30.5 };
  for (const fixture of androidWire.pages) {
    const metric = fixture.metric as HealthMetric;
    const s = setup('health-connect', { readHistory: async () => fixture.page as NativeHealthPage });
    const result = await s.client.historyPage({ metric, fromTimeMs: androidWire.fromTimeMs, toTimeMs: androidWire.toTimeMs });
    assert.equal(result.changes.length, 1); assert.equal(result.hasMore, false);
    const change = result.changes[0]; assert.equal(change.type, 'upsert');
    if (change.type !== 'upsert') assert.fail('Expected a native SDK record');
    const record = change.record;
    assert.equal(record.id, fixture.page.changes[0].record.id);
    assert.equal(record.nativeType, fixture.page.changes[0].record.nativeType);
    assert.equal(record.origin.appId, 'org.healthcodec.fixtures');
    assert.equal(record.origin.recordingMethod, 3);
    assert.equal(record.source.targetUserId, 'p1'); assert.equal(record.source.deviceId, 'phone-1');
    assert.equal(record.startZoneOffsetSeconds, 0); assert.equal(record.endZoneOffsetSeconds, 0);
    assert.equal(record.modifiedTimeMs, 1790942400000);
    if (metric === 'heartRate') {
      assert.equal(record.kind, 'series'); if (record.kind !== 'series') assert.fail('Expected native heart-rate series');
      assert.ok(record.timestampsMs instanceof Float64Array); assert.ok(record.values instanceof Float64Array);
      assert.deepEqual([...record.timestampsMs], [1790856001000, 1790856002000]); assert.deepEqual([...record.values], [72, 73]);
    } else if (metric === 'sleep') {
      assert.equal(record.kind, 'sleep'); if (record.kind !== 'sleep') assert.fail('Expected native sleep stages');
      assert.deepEqual(record.stages, [{ startTimeMs: 1790856100000, endTimeMs: 1790857000000, stage: 'light', nativeStage: 4 }]);
    } else {
      assert.equal(record.kind, 'quantity'); if (record.kind !== 'quantity') assert.fail('Expected native quantity');
      assert.equal(record.value, quantities[metric]); assert.equal(record.unit, healthMetrics[metric].unit);
    }
    s.client.close();
  }
});

test('local factories collect nothing or prompt on construction; availability remains explicit', async () => {
  const s = setup(); assert.equal(s.calls.length, 0); assert.equal(s.client.provider, 'health-connect');
  const state = await s.client.availability(); assert.equal(state.availability, 'available'); assert.equal(state.metrics.length, 33);
  assert.equal(s.calls[0].input.provider, 'health-connect'); assert.ok(s.calls[0].input.requestId);
  s.client.close(); assert.equal(s.client.closed, true); await assert.rejects(s.client.availability(), /closed/);
});
test('HealthKit live lifecycle getters and permission privacy semantics survive its provider-specific facade', async () => {
  const gate = pause<any>(), s = setup('healthkit', { availability: () => gate.promise });
  const pending = s.client.availability(); assert.equal(s.client.inFlight, 1);
  gate.resolve({ provider: 'healthkit', platform: 'ios', availability: 'available', metrics: ['heartRate'] }); await pending; assert.equal(s.client.inFlight, 0);
  assert.equal('beginChanges' in s.client, false);
  assert.deepEqual((await s.client.requestReadAccess(['heartRate'])).readAccess, { heartRate: 'unknown' });
  s.client.close(); assert.equal(s.client.closed, true);
});
test('requesting access is separate from reading; empty HealthKit data is never interpreted as denial', async () => {
  const s = setup('healthkit', { readHistory: async () => page('healthkit') });
  assert.equal((await s.client.readAccess(['heartRate'])).readAccess.heartRate, 'unknown');
  assert.equal((await s.client.historyPage(history)).changes.length, 0);
  assert.equal(s.calls.some(c => c.method === 'requestReadAccess'), false);
  const wrong = setup('healthkit', { requestReadAccess: async () => ({ provider: 'healthkit', readAccess: { heartRate: 'granted' } }) });
  await assert.rejects(wrong.client.requestReadAccess(['heartRate']), /authorization semantics/);
});
test('unsupported HRV variants are rejected before native I/O; SDNN and RMSSD stay distinct', async () => {
  const hk = setup('healthkit'), hc = setup();
  await assert.rejects(hk.client.readAccess(['hrvRmssd']), /Unsupported/); await assert.rejects(hc.client.readAccess(['hrvSdnn']), /Unsupported/);
  assert.equal(hk.calls.length + hc.calls.length, 0); assert.equal(healthMetrics.hrvSdnn.unit, 'ms'); assert.equal(healthMetrics.hrvRmssd.unit, 'ms');
});
test('raw quantities preserve native IDs, origin, interval, units and immutable participant binding', async () => {
  const s = setup(); s.options.targetUserId = 'other';
  const response = await s.client.historyPage(history); const change = response.changes[0]; assert.equal(change.type, 'upsert'); if (change.type !== 'upsert') return;
  assert.equal(change.record.value, 72); assert.equal(change.record.source.targetUserId, 'p1'); assert.equal(Object.isFrozen(change.record.source), true); assert.equal(change.record.origin.appId, 'com.example.sensor');
  assert.equal(healthRecordKey(change.record), healthRecordKey({ ...change.record, source: { ...change.record.source, connectionId: 'new-session' } }));
  assert.notEqual(healthRecordKey(change.record), healthRecordKey({ ...change.record, source: { ...change.record.source, targetUserId: 'p2' } }));
});
test('heart-rate native series retain parent IDs and become owned compact typed arrays', async () => {
  const record: NativeHealthRecord = { ...quantity(), kind: 'series', unit: 'bpm', timestampsMs: [1000, 1100], values: [60, 61], endTimeMs: 1200 } as any;
  const s = setup('health-connect', { readHistory: async () => page('health-connect', [{ type: 'upsert', record }]) });
  const change = (await s.client.historyPage(history)).changes[0]; assert.equal(change.type, 'upsert');
  if (change.type !== 'upsert' || change.record.kind !== 'series') return;
  assert.deepEqual([...change.record.timestampsMs], [1000, 1100]); assert.deepEqual([...change.record.values], [60, 61]); assert.ok(change.record.values instanceof Float64Array);
  (record as any).values[0] = 999; assert.equal(change.record.values[0], 60); assert.equal(change.record.id, 'record-1');
});
test('sleep stages preserve intervals and native codes without inventing totals', async () => {
  const record: NativeHealthRecord = { ...quantity('sleep'), kind: 'sleep', endTimeMs: 2000, stages: [{ startTimeMs: 1000, endTimeMs: 2000, stage: 'light', nativeStage: 4 }] } as any;
  const s = setup('health-connect', { readHistory: async () => page('health-connect', [{ type: 'upsert', record }]) });
  const change = (await s.client.historyPage({ ...history, metric: 'sleep' })).changes[0];
  assert.equal(change.type, 'upsert'); if (change.type === 'upsert' && change.record.kind === 'sleep') assert.deepEqual(change.record.stages, (record as any).stages);
});
test('native change order is preserved when the same record is inserted, deleted and reinserted', async () => {
  const s = setup('health-connect', { readChanges: async () => page('health-connect', [{ type: 'upsert', record: quantity() }, { type: 'delete', id: 'record-1' }, { type: 'upsert', record: quantity('heartRate', 'bpm', { value: 80 }) }], { nextToken: 'new' }) });
  const cursor = await (s.client as ReturnType<typeof createHealthConnect>).beginChanges('heartRate');
  const result = await s.client.changesPage({ metric: 'heartRate', cursor }); assert.deepEqual(result.changes.map(c => c.type), ['upsert', 'delete', 'upsert']);
  const deletion = result.changes[1]; assert.equal(deletion.source, s.client.source); assert.equal(deletion.metric, 'heartRate');
});
test('history cursors are JSON-serializable and scoped to user, device, provider, metric and exact window', async () => {
  const s = setup('health-connect', { readHistory: async () => page('health-connect', [], { nextToken: 'page-2', hasMore: true }) });
  const cursor = JSON.parse(JSON.stringify((await s.client.historyPage(history)).nextCursor));
  for (const changed of [{ targetUserId: 'p2' }, { deviceId: 'phone2' }, { provider: 'healthkit' }, { metric: 'steps' }, { kind: 'changes' }, { version: 1 }, { fromTimeMs: 1 }, { toTimeMs: 3000 }]) await assert.rejects(s.client.historyPage({ ...history, cursor: { ...cursor, ...changed } }), /Cursor scope/);
  const resumed = createHealthConnect({ ...s.options, connectionId: 'new-session' }); await resumed.historyPage({ ...history, cursor });
});
test('history iterator is demand-driven and isolates pagination from caller mutations', async () => {
  const seen: any[] = [], s = setup('health-connect', { readHistory: async input => { seen.push(input); return page('health-connect', [], seen.length === 1 ? { nextToken: 'page2', hasMore: true } : {}); } });
  const iterator = s.client.history(history); assert.equal(seen.length, 0);
  const first = (await iterator.next()).value!; assert.equal(seen.length, 1); assert.equal(first.hasMore, true);
  first.nextCursor!.token = 'tampered'; first.hasMore = false;
  await iterator.next(); assert.equal(seen.length, 2); assert.equal(seen[1].token, 'page2'); await iterator.return();
});
test('stuck native cursors and page-count budgets fail explicitly with the previous cursor available', async () => {
  const s = setup('health-connect', { readHistory: async () => page('health-connect', [], { nextToken: 'same', hasMore: true }) });
  const iterator = s.client.history(history); const first = await iterator.next(); assert.equal(first.value!.nextCursor!.token, 'same'); await assert.rejects(iterator.next(), /did not advance/);
  const limited = s.client.history({ ...history, maxPages: 1 }); await limited.next(); await assert.rejects(limited.next(), /page budget/);
});
test('Health Connect begins a changes token before backfill; HealthKit uses a fixed predicate and anchor', async () => {
  const hc = setup(); await assert.rejects(hc.client.changesPage({ metric: 'heartRate' }), /beginChanges/);
  const cursor = await (hc.client as ReturnType<typeof createHealthConnect>).beginChanges('heartRate'); await hc.client.historyPage(history); await hc.client.changesPage({ metric: 'heartRate', cursor });
  await assert.rejects(hc.client.changesPage({ metric: 'heartRate', cursor, pageSize: 10 }), /manages changes page size/);
  assert.deepEqual(hc.calls.map(c => c.method), ['beginChanges', 'readHistory', 'readChanges']);
  const hk = setup('healthkit'); await assert.rejects(hk.client.changesPage({ metric: 'heartRate' }), /fromTimeMs/);
  const first = await hk.client.changesPage({ metric: 'heartRate', fromTimeMs: 0 }); await hk.client.changesPage({ metric: 'heartRate', cursor: first.nextCursor });
  await assert.rejects(hk.client.changesPage({ metric: 'heartRate', cursor: first.nextCursor, fromTimeMs: 100 }), /Cursor scope/);
});
test('expired change tokens request reconciliation without silently resetting or advancing state', async () => {
  const s = setup('health-connect', { readChanges: async () => page('health-connect', [], { resetRequired: true }) });
  const cursor = await (s.client as ReturnType<typeof createHealthConnect>).beginChanges('heartRate'); const before = JSON.stringify(cursor);
  await assert.rejects(s.client.changesPage({ metric: 'heartRate', cursor }), HealthCursorResetRequired); assert.equal(JSON.stringify(cursor), before);
});
test('invalid units, timestamps, metrics, records and point budgets fail without partial delivery', async () => {
  for (const record of [quantity('heartRate', 'Hz'), quantity('steps', 'count'), quantity('heartRate', 'bpm', { value: NaN }), quantity('heartRate', 'bpm', { endTimeMs: 0 }), quantity('heartRate', 'bpm', { kind: 'series', timestampsMs: [999], values: [60] }), quantity('heartRate', 'bpm', { kind: 'series', timestampsMs: [1001, 1000], values: [60, 61], endTimeMs: 1100 })]) {
    const s = setup('health-connect', { readHistory: async () => page('health-connect', [{ type: 'upsert', record }]) }); await assert.rejects(s.client.historyPage(history));
  }
  const bounded = setup('health-connect', { readHistory: async () => page('health-connect', [{ type: 'upsert', record: quantity() }, { type: 'delete', id: 'record2' }]) }, { maxRecordsPerResponse: 1 });
  await assert.rejects(bounded.client.historyPage(history), /change count/);
  const one = setup('health-connect', {}, { maxRecordsPerResponse: 1 });
  assert.equal((await one.client.historyPage(history)).changes.length, 1); assert.equal(one.calls[0].input.pageSize, 1);
  const points = setup('health-connect', { readHistory: async () => page('health-connect', [{ type: 'upsert', record: { ...quantity(), kind: 'series', timestampsMs: [1000, 1001], values: [60, 61], endTimeMs: 1100 } as any }]) }, { maxPointsPerResponse: 1 }); await assert.rejects(points.client.historyPage(history), /series length/);
});
test('pre-aborted operations and invalid queries do not touch native APIs', async () => {
  const s = setup(), controller = new AbortController(); controller.abort();
  await assert.rejects(s.client.historyPage({ ...history, signal: controller.signal }), { name: 'AbortError' });
  await assert.rejects(s.client.historyPage({ ...history, toTimeMs: -1 })); await assert.rejects(s.client.historyPage({ ...history, pageSize: 0 })); assert.equal(s.calls.length, 0);
});
test('cancellation keeps capacity bounded until the native host acknowledges; late results are ignored', async () => {
  const native = pause<any>(), acknowledged = pause(), controller = new AbortController();
  const s = setup('health-connect', { availability: () => native.promise, cancel: () => acknowledged.promise }, { maxConcurrent: 1 });
  const pending = s.client.availability({ signal: controller.signal }); controller.abort(); await assert.rejects(pending, { name: 'AbortError' });
  await assert.rejects(s.client.availability(), NativeHealthBusyError); acknowledged.resolve(); await Promise.resolve(); await Promise.resolve(); assert.equal(s.client.inFlight, 0);
  native.resolve({ provider: 'wrong' }); await Promise.resolve(); assert.equal(s.client.inFlight, 0);
});
test('timeouts and close cancel pending work; repeated close is safe and HealthKit getters remain live', async () => {
  const never = new Promise<any>(() => {}), s = setup('healthkit', { availability: () => never }, { timeoutMs: 5 });
  await assert.rejects(s.client.availability(), /timed out/); await Promise.resolve(); assert.equal(s.cancellations.length, 1);
  const t = setup('healthkit', { availability: () => never }); const pending = t.client.availability(); t.client.close(); t.client.close(); await assert.rejects(pending, { name: 'AbortError' }); assert.equal(t.client.closed, true);
});
test('bridge errors release request capacity and mismatched provider results are rejected', async () => {
  const s = setup('health-connect', { availability: async () => { throw new Error('native failure'); } }, { maxConcurrent: 1 }); await assert.rejects(s.client.availability(), /native failure/); assert.equal(s.client.inFlight, 0);
  const t = setup('health-connect', { readHistory: async () => page('healthkit') }); await assert.rejects(t.client.historyPage(history), /provider mismatch/);
});

