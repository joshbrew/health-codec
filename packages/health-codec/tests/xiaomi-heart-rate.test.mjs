import test from 'node:test';
import assert from 'node:assert/strict';
import { createHealthApi } from '../dist/api/index.js';
import { xiaomiHeartRateDevice, xiaomiHeartRateModels } from '../dist/local/xiaomi/heart-rate.js';
import { createCapacitorBluetooth } from '../dist/local/capacitor.js';
// Reuse the standard-service synthetic transport, not a captured vendor protocol.
import { helioStrapFixture as standardFixture } from './helio-strap-fixture.mjs';
const tick = () => new Promise(resolve => setTimeout(resolve, 0));
const fixture = () => { const f = standardFixture();const { heartRatePushEnabled: _oldSetting, ...native } = f.options;return { ...f, setup: { ...native, broadcastEnabled: true } }; };
const handle = (model = 'smart-band-10', bounds) => createHealthApi({ band: xiaomiHeartRateDevice(model, bounds) }).device('band');

test('six documented setting scopes stay inert and give model-specific guidance before radio access', async () => {
  for (const model of xiaomiHeartRateModels) {
    const f = fixture(), band = handle(model);assert.equal(f.calls.length, 0);
    const result = await band.setup({ ...f.setup, broadcastEnabled: false });assert.equal(result.status, 'action-required');assert.equal(result.action.kind, 'bluetooth');assert.match(result.action.description, /Share HR|HR broadcast/);assert.equal(f.calls.length, 0);
  }
  assert.throws(() => xiaomiHeartRateDevice('redmi-watch-5'));assert.throws(() => xiaomiHeartRateDevice('smart-band-9'));assert.throws(() => xiaomiHeartRateDevice('smart-band-10', { maxBufferedReadings: 0 }));
});
test('strict setup rejects cloud fields,accessors,symbols and ambiguous confirmation without I/O', async () => {
  const f = fixture();let reads = 0;
  for (const extra of [{ apiKey: 'not-accepted' }, { broadcastEnabled: 'yes' }, { get broadcastEnabled() { reads++;return true; } }, { [Symbol('extra')]: true }]) {
    const input = Object.defineProperties({ ...f.setup }, Object.getOwnPropertyDescriptors(extra));await assert.rejects(handle().start(input));
  }
  assert.equal(reads, 0);assert.equal(f.calls.length, 0);
  assert.equal((await handle().setup({ ...f.setup, broadcastEnabled: undefined })).status, 'action-required');
});
test('all documented scopes reuse standard service and preserve optional native HR/RR/contact/energy fields', async () => {
  for (const model of xiaomiHeartRateModels) {
    const f = fixture(), band = handle(model);await band.start(f.setup);const reading = band.getHeartRate();await tick();f.characteristic.emit([0x1f, 0x58, 2, 0x34, 0x12, 0, 4, 0, 2]);
    const result = await reading;assert.equal(result.status, 'ok');assert.equal(result.raw, result.data.heartRate);assert.equal(result.raw.hr, 600);assert.deepEqual([...result.raw.rrIntervalsMs], [1000, 500]);assert.equal(result.raw.sensorContact, 'detected');assert.equal(result.raw.energyExpendedKj, 0x1234);assert.equal(result.raw.timestamp, 1234);assert.equal(result.raw.source.targetUserId, 'fixture-owner');
    assert.ok(f.calls.some(c => c[0] === 'service' && c[1] === 'heart_rate'));assert.ok(f.calls.some(c => c[0] === 'characteristic' && c[1] === 'heart_rate_measurement'));await band.disconnect();
  }
});
test('plain BPM with zero is retained without inferring beat intervals,PPG,HRV or a model identity', async () => {
  const f = fixture(), band = handle();await band.start(f.setup);const reading = band.getHeartRate();await tick();f.characteristic.emit([0, 0]);const r = await reading;
  assert.equal(r.raw.hr, 0);assert.equal(r.raw.rrIntervalsMs.length, 0);assert.equal(r.raw.energyExpendedKj, undefined);assert.equal(r.raw.sensorContact, 'not-supported');assert.equal((await band.getPpg()).status, 'unsupported');assert.equal((await band.getHrv()).status, 'unsupported');assert.equal(band.api.connection().deviceName, f.device.name);await band.disconnect();
});
test('chooser probes standard service without a guessed name or private authentication writes', async () => {
  const f = fixture(), band = handle();await band.start({ ...f.setup, device: undefined, bluetooth: f.bluetooth });assert.deepEqual(f.calls[0], ['chooser', { filters: [{ services: ['heart_rate'] }] }]);await band.disconnect();
});
test('stream iterator return leaves sampling owned until explicit disconnect and stale notifications are fenced', async () => {
  const f = fixture(), band = handle();await band.start(f.setup);const stream = band.stream('heartRate');const reading = stream.next();await tick();f.characteristic.emit([0, 72]);assert.equal((await reading).value.raw.hr, 72);await stream.return();assert.equal(f.calls.some(c => c[0] === 'disconnect'), false);
  await band.disconnect();f.characteristic.emit([0, 90]);assert.equal(f.calls.filter(c => c[0] === 'disconnect').length, 1);assert.equal(f.calls.filter(c => c[0] === 'stopNotifications').length, 1);
});
test('aborting a common read closes the owned link once and delivers no late notification', async () => {
  const f = fixture(), band = handle();await band.start(f.setup);const controller = new AbortController(), reading = band.getHeartRate({ signal: controller.signal });await tick();controller.abort();assert.equal((await reading).status, 'aborted');await tick();f.characteristic.emit([0, 88]);await band.disconnect();assert.equal(f.calls.filter(c => c[0] === 'disconnect').length, 1);
});
test('malformed frames and bounded-buffer overflow fail explicitly instead of accumulating history', async () => {
  for (const overflow of [false, true]) {
    const f = fixture(), band = handle('smart-band-11', { maxBufferedReadings: 1 });await band.start(f.setup);f.characteristic.emit(overflow ? [0, 70] : [0x10, 70]);if (overflow) f.characteristic.emit([0, 71]);await tick();await tick();assert.equal((await band.getHeartRate()).status, 'source-error');assert.equal(f.calls.filter(c => c[0] === 'disconnect').length, 1);await band.disconnect();
  }
});
test('injected Capacitor transport uses exact standard UUIDs without loading its native plugin', async () => {
  const f = fixture(), bluetooth = createCapacitorBluetooth(f.native), band = handle('smart-band-10-pro');assert.equal(f.calls.length, 0);await bluetooth.initialize();await band.start({ ...f.setup, device: undefined, bluetooth });const reading = band.getHeartRate();await tick();f.emitNative([0x16, 70, 0, 4]);const r = await reading;
  assert.equal(r.raw.hr, 70);assert.equal(r.raw.rrIntervalsMs[0], 1000);assert.equal(r.raw.source.transport, 'capacitor-ble');assert.deepEqual(f.calls.find(c => c[0] === 'nativeStart').slice(1), ['0000180d-0000-1000-8000-00805f9b34fb', '00002a37-0000-1000-8000-00805f9b34fb']);await band.disconnect();await bluetooth.close();assert.equal(f.calls.filter(c => c[0] === 'nativeDisconnect').length, 1);
});
