import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readTcx, tcxDevice } from '../dist/files/tcx.js';
import { readTcx as canonicalReadTcx } from '../dist/files/health-xml.js';
import { createHealthApi } from '../dist/api/index.js';
import { Worker } from 'node:worker_threads';
import { readRecordingInWorker } from '../dist/files/recording-worker.js';
const xml = await readFile(new URL('./fixtures/tcx-route-reference.tcx', import.meta.url), 'utf8');
const collect = async input => { const out = [];for await (const value of input) out.push(value);return out; };
const band = options => createHealthApi({ route: tcxDevice(options) }).device('route');

test('isolated native reader matches the one canonical parser including raw XML and course/segment boundaries', async () => {
  const rows = await collect(readTcx(xml));assert.deepEqual(rows, await collect(canonicalReadTcx(xml)));
  const points = rows.filter(r => r.kind === 'point');assert.deepEqual(points.map(p => [p.containerIndex, p.segmentIndex]), [[0, 0], [0, 1], [1, 0]]);
  assert.equal(points[0].point.latitude, 0);assert.equal(points[0].point.longitude, 0);assert.equal(points[0].point.altitudeMeters, -1);assert.equal(points[0].point.heartRateBpm, 65);assert.equal(points[0].point.cadencePerMinute, 0);assert.equal(points[0].point.speedMetersPerSecond, 0);assert.equal(points[0].point.powerWatts, 0);
  assert.equal(points[0].point.time, '2026-11-02T10:00:00+02:00');assert.match(points[0].rawXml, /u:Unknown label="A &amp; B"/);assert.equal(points[2].point.heartRateBpm, undefined);assert.ok(rows.some(r => r.node.localName === 'CoursePoint' && r.kind === 'metadata'));
});
test('setup is inert and common getters replay independently with specific typed fields and raw events', async () => {
  let reads = 0;const bytes = new TextEncoder().encode(xml), d = band();await d.start({ size: bytes.length, async read(offset, length) { reads++;return bytes.slice(offset, offset + length); } });assert.equal(reads, 0);
  for (const [method, field] of [['getHeartRate', 'heartRateBpm'], ['getCadence', 'cadencePerMinute'], ['getSpeed', 'speedMetersPerSecond'], ['getPower', 'powerWatts']]) {
    const r = await d[method]();assert.equal(r.status, 'ok');assert.equal(Object.values(r.data)[0][field], field === 'heartRateBpm' ? 65 : 0);assert.equal(r.raw.kind, 'point');assert.match(r.raw.rawXml, /HeartRateBpm/);
  }
  assert.equal(reads, 4);assert.equal(typeof d.api.readTcx, 'function');await d.disconnect();
});
test('activity streams reach finite EOF without polling and retain source order across containers', async () => {
  const d = band();await d.start(xml);const rows = await collect(d.stream('activity'));assert.ok(rows.length > 4);assert.ok(rows.every(r => r.status === 'ok'));assert.deepEqual(rows.map(r => r.raw), await collect(readTcx(xml)));await d.disconnect();
});
test('a course without heart-rate samples returns explicit unsupported and an empty finite HR stream', async () => {
  const course = xml.replace(/<t:HeartRateBpm>[\s\S]*?<\/t:HeartRateBpm>/g, ''), d = band();await d.start(course);const result = await d.getHeartRate();assert.equal(result.status, 'unsupported');assert.equal(result.code, 'field-unavailable');assert.deepEqual(await collect(d.stream('heartRate')), []);assert.equal((await d.getSleep()).status, 'unsupported');await d.disconnect();
});
test('iterator return releases the replay lease; overlapping common scans are bounded', async () => {
  const d = band();await d.start(xml);const active = d.stream('activity');assert.equal((await active.next()).value.status, 'ok');const blocked = await d.getHeartRate();assert.equal(blocked.code, 'busy');await active.return();assert.equal((await d.getHeartRate()).status, 'ok');await d.disconnect();
});
test('disconnect cancels and fences delayed input while restart waits for actual settlement', async () => {
  const bytes = new TextEncoder().encode(xml);let resolveRead, requestSignal;
  const d = band();await d.start({ size: bytes.length, read(offset, length, signal) { requestSignal = signal;return new Promise(resolve => { resolveRead = () => resolve(bytes.slice(offset, offset + length)); }); } });
  const pending = d.getHeartRate();await new Promise(resolve => setTimeout(resolve, 0));await d.disconnect();assert.equal((await pending).status, 'closed');assert.equal(requestSignal.aborted, true);await assert.rejects(d.start(xml));resolveRead();await new Promise(resolve => setTimeout(resolve, 0));await d.start(xml);assert.equal((await d.getHeartRate()).status, 'ok');await d.disconnect();
});
test('byte/token/depth/subtree limits and invalid options reject without unlimited buffering', async () => {
  for (const options of [{ maxBytes: 10 }, { maxRecordChars: 10 }, { maxRecordNodes: 1 }, { maxDepth: 2 }, { maxTokenChars: 64 }, { maxEvents: 4 }]) {
    const d = band(options);await d.start(xml);const results = await collect(d.stream('activity'));assert.ok(results.some(r => r.status === 'source-error'));await d.disconnect();
  }
  assert.throws(() => tcxDevice({ maxBytes: 0 }));assert.throws(() => tcxDevice({ allowInternalDoctype: true }));let calls = 0;assert.throws(() => tcxDevice({ get maxBytes() { calls++;return 1; } }));assert.equal(calls, 0);
});
test('wrong namespaces,DTD/entities,duplicate fields and malformed tails remain explicit parser failures', async () => {
  for (const input of [xml.replaceAll('http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2', 'urn:wrong'), '<!DOCTYPE r SYSTEM "https://not-read.invalid"><r/>', xml.replace('<t:Cadence>0</t:Cadence>', '<t:Cadence>0</t:Cadence><t:Cadence>1</t:Cadence>'), xml.replace('</t:TrainingCenterDatabase>', '')]) {
    const d = band();await d.start(input);const rows = await collect(d.stream('activity'));assert.ok(rows.some(r => r.status === 'source-error'));await d.disconnect();
  }
});
test('data yielded before malformed tail is a checked prefix,not a whole-document validity claim', async () => {
  const d = band();await d.start(xml.replace('</t:TrainingCenterDatabase>', ''));assert.equal((await d.getHeartRate()).status, 'ok');const rows = await collect(d.stream('activity'));assert.equal(rows.at(-1).status, 'source-error');await d.disconnect();
});
test('numeric projection preserves a supplied zero HR without claiming full XSD validity', async () => {
  const d = band();await d.start(xml.replace('<t:Value>65</t:Value>', '<t:Value>0</t:Value>'));assert.equal((await d.getHeartRate()).data.heartRate.heartRateBpm, 0);await d.disconnect();
});
test('existing real Node recording worker reuses the same TCX events with bounded acknowledged batches', async () => {
  const rows = [];
  const workerFactory = () => {
    const worker = new Worker(new URL('./fixtures/recording-node-worker.mjs', import.meta.url), { type: 'module' }), listeners = new Map();
    return { postMessage: (m, t) => worker.postMessage(m, t), terminate: () => worker.terminate(), addEventListener(type, listener) { const fn = type === 'message' ? data => listener({ data }) : listener;listeners.set(listener, fn);worker.on(type, fn); }, removeEventListener(type, listener) { const fn = listeners.get(listener);if (fn) worker.off(type, fn);listeners.delete(listener); } };
  };
  let callbacks = 0;
  await readRecordingInWorker(xml, { format: 'tcx', batchSize: 2, workerFactory, async onBatch(events) { callbacks++;assert.ok(events.length <= 2);rows.push(...events);await new Promise(resolve => setTimeout(resolve, 1)); } });
  assert.ok(callbacks > 1);assert.deepEqual(rows, await collect(readTcx(xml)));
});
test('untyped history filters,accessors and unknown request fields are rejected before file reads', async () => {
  let reads = 0, getters = 0;const bytes = new TextEncoder().encode(xml), d = band();await d.start({ size: bytes.length, async read(offset, length) { reads++;return bytes.slice(offset, offset + length); } });
  for (const request of [{ fromTimeMs: 0 }, { cursor: 'not-supported' }, { get cursor() { getters++;return 'not-supported'; } }]) assert.equal((await d.getHeartRate(request)).status, 'source-error');
  assert.equal(reads, 0);assert.equal(getters, 0);await d.disconnect();
});
