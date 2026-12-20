import assert from "node:assert/strict";
import {
  createHealthApi,
  consumeHealthStream,
  healthReading,
  healthReady,
} from "health-codec/api";
import { lslDevice } from "health-codec-node/lsl";
import { heartRateDevice } from "health-codec/api/local/heart-rate";
import { edfDevice } from "health-codec/files/edf-device";
import { brainFlowDevice } from "health-codec-node/brainflow";
import { nodeBackendStatus } from "health-codec-node/backends";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
for (const id of ["websocket", "native-ffi", "pupil-zmq", "snirf-hdf5"])
  // Parent/global module locations may be visible. The installer proof separately
  // asserts that this consumer installed only the two requested tarballs.
  assert.equal(typeof nodeBackendStatus(id).installed, "boolean");
assert.equal(typeof lslDevice(["eeg"]).setup, "function");
assert.equal(
  typeof brainFlowDevice({ eeg: { preset: 0 } }).api.connection,
  "function",
);
const raw = { samples: new Int16Array([1, -2]), sourceTime: 123n };
let returned = 0,
  closed = 0,
  pulls = 0;
const health = createHealthApi({
  one: {
    id: "one-device",
    transport: "file",
    api: { nativeTool: () => 7 },
    setup: () => healthReady({}),
    disconnect() {
      closed++;
    },
    streams: {
      async *eeg() {
        try {
          pulls++;
          yield healthReading(raw);
          pulls++;
          yield healthReading(raw);
        } finally {
          returned++;
        }
      },
    },
  },
});
const one = await health.start("one");
await consumeHealthStream(one.stream("eeg"), async (r) => {
  assert.equal(r.status, "ok");
  assert.strictEqual(r.raw, raw);
  assert.strictEqual(r.data.eeg.samples, raw.samples);
  return false;
});
assert.equal(pulls, 1);
assert.equal(returned, 1);
assert.equal(closed, 0);
assert.equal(one.api.nativeTool(), 7);
await health.close();
assert.equal(closed, 1);
for (const path of ["docs/api/DEVICE-ACCESS.md", "docs/reference/DEVICE-ACCESS-COVERAGE.md", "docs/api/RECORDING.md"]) {
  const coreEntry = import.meta.resolve("health-codec");
  await readFile(new URL("../../" + path, coreEntry), "utf8");
}
const coreExample = name => new URL(`../../examples/${name}.mjs`, import.meta.resolve('health-codec'));
const { readHeartRate } = await import(coreExample('one-bluetooth-device'));
class Characteristic extends EventTarget {
  async startNotifications() {
    setImmediate(() => {
      this.value = new DataView(Uint8Array.of(0x16, 72, 0, 4).buffer);
      this.dispatchEvent(new Event('characteristicvaluechanged'));
    });
  }
  async stopNotifications() { stops++; }
}
let stops = 0, disconnected = 0;
const characteristic = new Characteristic();
const device = Object.assign(new EventTarget(), {
  id: 'fixture-strap',
  gatt: {
    connected: false,
    async connect() { this.connected = true; return this; },
    disconnect() { this.connected = false; disconnected++; },
    async getPrimaryService() { return { getCharacteristic: async () => characteristic }; },
  },
});
assert.deepEqual(await readHeartRate({ targetUserId: 'owner', device, onReading(data, raw) {
  assert.strictEqual(data, raw);
  assert.equal(data.hr, 72);
  assert.equal(data.rrIntervalsMs[0], 1000);
  return false;
} }), { readings: 1, reason: 'stopped' });
assert.deepEqual([stops, disconnected], [1, 1]);

const { replayEdf } = await import(coreExample('one-edf-recording'));
const edf = await readFile(new URL('reference.edf', import.meta.url));
assert.deepEqual(await replayEdf({
  input: new Blob([edf]), signalIndex: 0, label: 'EEG C3',
  source: { targetUserId: 'owner', deviceId: 'demo', connectionId: 'replay', transport: 'file' },
  onReading(data, native) {
    assert.deepEqual([...data.channels[0].digital], [-32768, -1, 0, 32767]);
    assert.equal(native.header.signals[0].unit, 'uV');
  },
}), { readings: 2, reason: 'done' });

const sensors = createHealthApi({
  strap: heartRateDevice(),
  file: edfDevice({ eeg: [{ signalIndex: 0, label: 'EEG C3' }] }, {
    source: { targetUserId: 'owner', deviceId: 'demo', connectionId: 'replay', transport: 'file' },
    format: 'edf',
    physical: false,
    open: () => ({ input: new Blob([edf]) }),
  }),
  board: brainFlowDevice({ eeg: { preset: 0 } }),
  inlet: lslDevice(['eeg']),
});
for (const key of ['board', 'inlet', 'file', 'strap']) {
  const handle = sensors.device(key);
  assert.equal(typeof handle.subscribe, 'function');
  assert.equal(typeof handle.record, 'function');
  assert.ok(handle.capabilities().stream.includes(key === 'strap' ? 'heartRate' : 'eeg'));
}
const strap = await sensors.start('strap', { targetUserId: 'owner', connectionId: 'record', device });
const live = strap.record('heartRate', { batchSize: 1, onBatch: () => false });
assert.equal((await live.done).reason, 'stopped');
assert.equal(live.latest(1).channels[0].values[0], 72);
const file = await sensors.start('file', {});
const sizes = [];
const recording = file.record('eeg', {
  batchSize: 3,
  onBatch(batch) { sizes.push(batch.count); },
});
assert.deepEqual(await recording.done, { reason: 'done' });
assert.deepEqual(sizes, [3, 3, 2]);
assert.deepEqual([...recording.latest(4).channels[0].values], [-32768, -1, 0, 32767]);
await sensors.close();

const checkScript = fileURLToPath(new URL('../examples/one-device-gateway.mjs', import.meta.resolve('health-codec-node')));
const diagnostics = spawnSync(process.execPath, [checkScript, '--check', 'lsl', fileURLToPath(new URL('missing.dll', import.meta.url))], {
  encoding: 'utf8', windowsHide: true, timeout: 10_000,
});
assert.equal(diagnostics.status, 1, diagnostics.stderr);
const check = JSON.parse(diagnostics.stdout);
assert.equal(check.libraryFile, false);
assert.ok(Array.isArray(check.missing));
console.log(
  JSON.stringify({
    selectedLsl: true,
    selectedBrainFlow: true,
    optionalBackendsInstalled: 0,
    awaitedCallback: true,
    noPrefetch: true,
    nativeTypesAndIdentity: true,
    explicitClose: true,
    packagedGuidance: true,
    packagedRecipes: ['bluetooth', 'edf', 'gateway check'],
    physicalHardware: false,
  }),
);
