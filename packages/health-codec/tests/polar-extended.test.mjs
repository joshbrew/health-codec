import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  decodePolarPacket,
  decodePolarPpiPacket,
  decodePolarPpgMetadata,
  decodePolarFeatures,
  encodePolarStart,
  decodePolarSettings,
  connectPolar,
  polarUuids,
} from "../dist/local/polar/index.js";
import { createHealthApi } from "../dist/api/index.js";
import { createCapacitorBluetooth } from "../dist/local/capacitor.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
import { polarDevice, polarPpiDevice } from "../dist/api/local-sources.js";
const vectors = JSON.parse(
  fs.readFileSync(new URL("./fixtures/polar-extended.json", import.meta.url)),
);
const view = (hex) =>
    new DataView(Uint8Array.from(Buffer.from(hex, "hex")).buffer),
  bytes = (...v) => new DataView(Uint8Array.from(v).buffer),
  tick = () => new Promise((r) => setTimeout(r, 0));
function frame(id, type, body, time = 2000000000n) {
  const b = new Uint8Array(10 + body.length),
    v = new DataView(b.buffer);
  b[0] = id;
  v.setBigUint64(1, time, true);
  b[9] = type;
  b.set(body, 10);
  return v;
}
const ppi = (time = 0n) =>
  frame(3, 0, [60, 0x20, 3, 10, 0, 6, 0, 0, 0, 255, 255, 0xff], time);
class Characteristic extends EventTarget {
  value;
  read = async () => bytes(15, 0xef, 0x1a);
  write = async () => {};
  readValue() {
    return this.read();
  }
  async startNotifications() {}
  writeValueWithResponse(v) {
    return this.write(v);
  }
  emit(v) {
    this.value = v;
    this.dispatchEvent(new Event("characteristicvaluechanged"));
  }
}
function fixture(extra = {}) {
  const cp = new Characteristic(),
    data = new Characteristic(),
    writes = [],
    blocks = [],
    intervals = [],
    errors = [];
  const device = Object.assign(new EventTarget(), {
    id: "polar-extended",
    gatt: {
      connected: false,
      async connect() {
        this.connected = true;
        return this;
      },
      disconnect() {
        this.connected = false;
        device.dispatchEvent(new Event("gattserverdisconnected"));
      },
      async getPrimaryService() {
        return {
          getCharacteristic: async (id) =>
            id === polarUuids.control ? cp : data,
        };
      },
    },
  });
  cp.write = async (b) => {
    writes.push([...b]);
    if (extra.beforeAck) await extra.beforeAck(b, { cp, data });
    cp.emit(bytes(240, b[0], b[1], 0, 0, ...(b[0] === 1 ? [0, 1, 10, 0] : [])));
  };
  return {
    cp,
    data,
    writes,
    blocks,
    intervals,
    errors,
    device,
    async connect(options = {}) {
      return connectPolar({
        targetUserId: "participant",
        connectionId: "session",
        device,
        onBlock: (b) => blocks.push(b),
        onPpi: (b) => intervals.push(b),
        onError: (e) => errors.push(e),
        ...options,
      });
    },
  };
}
test("17 independent Python vectors cover float deltas, motion calibration, scalars and wider PPG layouts", () => {
  for (const row of vectors.cases) {
    const r = decodePolarPacket(view(row.hex));
    assert.equal(r.deviceTimeNs, 2000000000n);
    assert.deepEqual(
      r.channels.map((c) => c.unit),
      row.units,
      row.id,
    );
    for (let c = 0; c < row.expected.length; c++)
      for (let i = 0; i < row.expected[c].length; i++)
        assert.ok(
          Math.abs(r.channels[c].values[i] - row.expected[c][i]) <= 1e-10,
          row.id + ": " + c + "," + i,
        );
  }
});
test("new uniform feature bits and PPI capability remain distinct from SDK/offline/location features", () => {
  const f = decodePolarFeatures(bytes(15, 0xef, 0x7e));
  assert.deepEqual(f.measurements, [
    "ecg",
    "ppg",
    "accelerometer",
    "gyroscope",
    "magnetometer",
    "skinTemperature",
    "pressure",
    "temperature",
  ]);
  assert.equal(f.ppiSupported, true);
  assert.equal(f.sdkModeSupported, true);
  assert.deepEqual(f.unhandledTypes, [10, 13, 14]);
});
test("advertised PPG channels are selected without imposing the old four-channel layout", () => {
  const advertised = decodePolarSettings(bytes(0, 1, 55, 0, 4, 1, 17));
  assert.deepEqual(
    [
      ...encodePolarStart(
        { measurement: "ppg", sampleRateHz: 55, channels: 17 },
        advertised,
      ),
    ],
    [2, 1, 0, 1, 55, 0, 4, 1, 17],
  );
  assert.throws(
    () =>
      encodePolarStart(
        { measurement: "magnetometer", sampleRateHz: 55, channels: 4 },
        advertised,
      ),
    /layout/,
  );
});
test("float raw and compressed scalar/motion frames reject nonfinite samples and unknown encodings", () => {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setFloat32(0, Infinity, true);
  for (const id of [7, 11, 12]) {
    assert.throws(() => decodePolarPacket(frame(id, 0, b)));
    assert.throws(() => decodePolarPacket(frame(id, 128, b)));
    assert.throws(() => decodePolarPacket(frame(id, 1, [0, 0, 0, 0])));
  }
  assert.throws(() => decodePolarPacket(frame(5, 0, [0, 0, 0, 0, 0, 0])));
});
test("float delta accumulator follows IEEE bit-pattern wrap without losing finite signed samples", () => {
  const rows = vectors.cases.filter((x) => x.id.includes("float-delta"));
  for (const r of rows)
    assert.deepEqual(
      [...decodePolarPacket(view(r.hex)).channels[0].values],
      [1.25, 1.5, -2.5],
    );
});
test("factor scales physical motion values without changing calibration/status words", () => {
  const mag = decodePolarPacket(
    view(vectors.cases.find((x) => x.id === "magnetometer-calibration").hex),
    { factor: 2 },
  );
  assert.equal(mag.channels[0].values[0], -0.402);
  assert.deepEqual([...mag.channels[3].values], [0, 3]);
  const ppg = decodePolarPacket(
    view(vectors.cases.find((x) => x.id === "ppg-layout-13").hex),
    { factor: 0.5 },
  );
  assert.deepEqual([...ppg.channels[0].values], [0, 0.5]);
  assert.deepEqual([...ppg.channels[2].values], [16777215, 3]);
});
test("PPI preserves native unsigned intervals, uncertainty, reserved flags and unavailable timestamps", () => {
  const p = decodePolarPpiPacket(ppi());
  assert.equal(p.sampleCount, 2);
  assert.deepEqual([...p.heartRateBpm], [60, 0]);
  assert.deepEqual([...p.intervalMs], [800, 0]);
  assert.deepEqual([...p.errorEstimateMs], [10, 65535]);
  assert.deepEqual([...p.flags], [6, 255]);
  assert.deepEqual([...p.blocker], [0, 1]);
  assert.deepEqual([...p.skinContactStatus], [1, 1]);
  assert.deepEqual([...p.skinContactSupported], [1, 1]);
  assert.deepEqual(p.sampleTimesNs, [null, null]);
  assert.equal(p.sampleRateHz, undefined);
});
test("PPI exact native timestamps reconstruct irregular intervals and reject underflow", () => {
  const f = frame(
      3,
      0,
      [60, 0x20, 3, 1, 0, 6, 60, 0x84, 3, 1, 0, 6],
      2000000000n,
    ),
    r = decodePolarPpiPacket(f);
  assert.deepEqual(r.sampleTimesNs, [1100000000n, 2000000000n]);
  assert.throws(
    () =>
      decodePolarPpiPacket(
        frame(3, 0, [60, 0x20, 3, 1, 0, 6, 60, 0x84, 3, 1, 0, 6], 10n),
      ),
    /underflow/,
  );
});
test("PPI framing, compression and sample budgets fail before returning a partial packet", () => {
  assert.throws(() => decodePolarPpiPacket(frame(3, 0, [1])));
  assert.throws(() => decodePolarPpiPacket(frame(3, 128, [1, 2, 3, 4, 5, 6])));
  assert.throws(() => decodePolarPpiPacket(ppi(), { maxSamples: 1 }));
  assert.throws(() => decodePolarPpiPacket(frame(0, 0, [1, 2, 3, 4, 5, 6])));
});
test("all five PPG metadata layouts preserve native unsigned payloads and exact sport IDs", () => {
  for (const type of [4, 9, 14]) {
    const n = type === 14 ? 1 : 12,
      body = [
        ...Array.from({ length: n }, (_, i) => i + 1),
        ...Array.from({ length: 2 * n }, (_, i) => i + 8),
      ],
      r = decodePolarPpgMetadata(frame(1, type, body));
    assert.equal(r.samples[0].kind, "gains");
    assert.equal(r.samples[0].numIntTs.length, n);
    assert.equal(r.samples[0].channel1GainTs[0], 0);
    assert.equal(r.samples[0].channel2GainTs[0], 1);
    assert.equal(r.raw.length, 10 + body.length);
  }
  const mode = decodePolarPpgMetadata(frame(1, 5, [255, 255, 255, 255]));
  assert.equal(mode.samples[0].operationMode, 4294967295);
  const sport = decodePolarPpgMetadata(frame(1, 6, Array(8).fill(255)));
  assert.equal(sport.samples[0].sportId, 18446744073709551615n);
});
test("metadata retains owned bytes with view offsets and rejects truncated/ambiguous events", () => {
  const original = frame(1, 14, [1, 2, 3]),
    padded = new Uint8Array(original.byteLength + 5);
  padded.set(new Uint8Array(original.buffer), 3);
  const r = decodePolarPpgMetadata(
    new DataView(padded.buffer, 3, original.byteLength),
  );
  padded.fill(0);
  assert.equal(r.raw[0], 1);
  assert.equal(r.raw.at(-1), 3);
  for (const type of [4, 5, 6, 9, 14])
    assert.throws(() => decodePolarPpgMetadata(frame(1, type, [1, 2])));
  assert.throws(() => decodePolarPpgMetadata(frame(1, 6, Array(16).fill(0))));
});
test("native PPI starts without settings negotiation or invented sample rate and stops explicitly", async () => {
  const f = fixture(),
    c = await f.connect();
  assert.equal(c.ppiActive, false);
  await c.startPpi();
  assert.deepEqual(f.writes, [[2, 3]]);
  assert.equal(c.ppiActive, true);
  f.data.emit(ppi());
  assert.equal(f.intervals.length, 1);
  assert.equal(f.intervals[0].source.targetUserId, "participant");
  assert.equal(f.intervals[0].sampleTimesNs[0], null);
  await c.stopPpi();
  assert.deepEqual(f.writes.at(-1), [3, 3]);
  assert.equal(c.ppiActive, false);
  await c.close();
});
test("PPI requires an explicit observer and device feature before issuing a start command", async () => {
  const f = fixture(),
    c = await f.connect({ onPpi: undefined });
  await assert.rejects(c.startPpi(), /onPpi/);
  assert.equal(f.writes.length, 0);
  await c.close();
  const absent = fixture();
  absent.cp.read = async () => bytes(15, 7, 0);
  const a = await absent.connect();
  await assert.rejects(a.startPpi(), /not advertised/);
  assert.equal(absent.writes.length, 0);
  await a.close();
});
test("early PPI packets remain queued until the matching start acknowledgement", async () => {
  let during = 0;
  const f = fixture({
      beforeAck: async (b) => {
        if (b[0] === 2 && b[1] === 3) {
          f.data.emit(ppi());
          during = f.intervals.length;
        }
      },
    }),
    c = await f.connect();
  await c.startPpi();
  assert.equal(during, 0);
  assert.equal(f.intervals.length, 1);
  assert.equal(c.pendingBlocks, 0);
  await c.close();
});
test("PPI callback backpressure shares bounded native capacity and closes on overflow", async () => {
  let release;
  const held = new Promise((r) => (release = r)),
    f = fixture(),
    c = await f.connect({ maxPendingBlocks: 1, onPpi: () => held });
  await c.startPpi();
  f.data.emit(ppi());
  f.data.emit(ppi());
  f.data.emit(ppi());
  assert.equal(c.closed, true);
  assert.ok(f.errors.some((e) => /queue full/.test(e.message)));
  release();
  await tick();
  assert.equal(c.pendingBlocks, 0);
});
test("PPG metadata retains a bounded latest-per-type view and can stream every native event", async () => {
  const observed = [],
    f = fixture(),
    c = await f.connect({ onPpgMetadata: (b) => observed.push(b) });
  await c.start({ measurement: "ppg", sampleRateHz: 10 });
  f.data.emit(frame(1, 14, [1, 2, 3]));
  f.data.emit(frame(1, 5, [1, 0, 0, 0]));
  f.data.emit(frame(1, 14, [4, 5, 6]));
  assert.equal(c.latestPpgMetadata.length, 2);
  assert.equal(observed.length, 3);
  assert.equal(c.latestPpgMetadata[0].samples[0].numIntTs[0], 4);
  assert.equal(observed[0].source.targetUserId, "participant");
  assert.equal(f.blocks.length, 0);
  await c.close();
  assert.equal(c.latestPpgMetadata.length, 0);
});
test("metadata does not advance the uniform waveform clock or appear as optical samples", async () => {
  const f = fixture(),
    c = await f.connect();
  await c.start({ measurement: "ppg", sampleRateHz: 10 });
  f.data.emit(frame(1, 14, [1, 2, 3], 3000000000n));
  f.data.emit(frame(1, 0, Array(12).fill(0), 2000000000n));
  assert.equal(c.closed, false);
  assert.equal(f.blocks.length, 1);
  assert.equal(f.blocks[0].polar.deviceTimeNs, 2000000000n);
  await c.close();
});
test("new native motion/scalar selections use actual PMD settings and preserve channel units", async () => {
  for (const [measurement, id, body] of [
    ["gyroscope", 5, [0, 0, 0, 0, 0, 0]],
    ["magnetometer", 6, [0, 0, 0, 0, 0, 0]],
    ["pressure", 11, [0, 0, 128, 63]],
    ["temperature", 12, [0, 0, 128, 63]],
    ["skinTemperature", 7, [0, 0, 128, 63]],
  ]) {
    const f = fixture(),
      c = await f.connect();
    await c.start({ measurement, sampleRateHz: 10 });
    f.data.emit(frame(id, id === 5 || id === 6 ? 128 : 0, body));
    assert.equal(f.blocks[0].polar.measurement, measurement);
    assert.equal(c.closed, false);
    await c.stop(measurement);
    await c.close();
  }
});
test("common PPI getter exposes native interval quality through heartRate and retains exact native tools", async () => {
  const f = fixture(),
    api = createHealthApi({ pulse: polarPpiDevice() }),
    pulse = await api.start("pulse", {
      targetUserId: "participant",
      connectionId: "session",
      device: f.device,
    });
  const pending = pulse.getHeartRate();
  await tick();
  assert.equal(pulse.api.connection().ppiActive, true);
  f.data.emit(ppi());
  const r = await pending;
  assert.equal(r.status, "ok");
  assert.equal(r.raw.intervalMs[0], 800);
  assert.equal(r.raw.sampleRateHz, undefined);
  assert.equal(pulse.api.connection().ppiActive, false);
  await pulse.disconnect();
});
test("common temperature can explicitly select skin temperature without a second generic lexicon", async () => {
  const f = fixture(),
    api = createHealthApi({
      skin: polarDevice({
        temperature: { measurement: "skinTemperature", sampleRateHz: 10 },
      }),
    }),
    skin = await api.start("skin", {
      targetUserId: "participant",
      connectionId: "session",
      device: f.device,
    }),
    pending = skin.getTemperature();
  await tick();
  f.data.emit(frame(7, 0, [0, 0, 128, 63]));
  const r = await pending;
  assert.equal(r.status, "ok");
  assert.equal(r.raw.polar.measurement, "skinTemperature");
  assert.equal(r.raw.channels[0].unit, "degC");
  await skin.disconnect();
});
test("SDK mode changes are explicit,serialized and blocked during any active acquisition", async () => {
  const f = fixture(),
    c = await f.connect();
  assert.equal(c.sdkModeState, "unknown");
  assert.equal(f.writes.length, 0);
  await c.setSdkMode(true);
  assert.equal(c.sdkModeState, "enabled");
  assert.deepEqual(f.writes.at(-1), [2, 9]);
  await c.startPpi();
  await assert.rejects(c.setSdkMode(false), /pending/);
  await c.stopPpi();
  await c.setSdkMode(false);
  assert.equal(c.sdkModeState, "disabled");
  assert.deepEqual(f.writes.at(-1), [3, 9]);
  await c.close();
});
test("PPG restart clears old metadata and does not mix two sensor configurations", async () => {
  const f = fixture(),
    c = await f.connect();
  await c.start({ measurement: "ppg", sampleRateHz: 10 });
  f.data.emit(frame(1, 14, [1, 2, 3]));
  assert.equal(c.latestPpgMetadata.length, 1);
  await c.stop("ppg");
  await c.start({ measurement: "ppg", sampleRateHz: 10 });
  assert.equal(c.latestPpgMetadata.length, 0);
  await c.close();
});
test("PPI and metadata validate numeric budget options and native PPI clock regression closes the link", async () => {
  for (const maxSamples of [0, 1.5, NaN, Infinity, 65537]) {
    assert.throws(() => decodePolarPpiPacket(ppi(), { maxSamples }));
    assert.throws(() =>
      decodePolarPpgMetadata(frame(1, 14, [1, 2, 3]), { maxSamples }),
    );
  }
  const f = fixture(),
    c = await f.connect();
  await c.startPpi();
  f.data.emit(ppi(2000000000n));
  f.data.emit(ppi(1000000000n));
  assert.equal(c.closed, true);
  assert.ok(f.errors.some((e) => /clock reset/.test(e.message)));
});
test("existing HTTP/socket wire encoding preserves irregular quality arrays,missing clocks and uint64 metadata", () => {
  const packet = decodePolarPpiPacket(ppi()),
    metadata = decodePolarPpgMetadata(frame(1, 6, Array(8).fill(255))),
    r = decodeHealthWire(encodeHealthWire({ packet, metadata }));
  assert.ok(r.packet.intervalMs instanceof Uint16Array);
  assert.deepEqual(r.packet.sampleTimesNs, [null, null]);
  assert.equal(r.metadata.samples[0].sportId, 18446744073709551615n);
  assert.deepEqual([...r.packet.flags], [6, 255]);
});
test("existing Capacitor transport carries the same PPI lifecycle and immutable participant identity", async () => {
  const callbacks = new Map(),
    seen = [],
    plugin = {
      initialize: async () => {},
      isEnabled: async () => true,
      requestDevice: async () => ({
        deviceId: "native-polar",
        name: "Polar synthetic",
      }),
      connect: async () => {},
      disconnect: async () => {},
      read: async () => bytes(15, 8, 0),
      writeWithoutResponse: async () => {},
      write: async (id, service, character, value) => {
        const b = new Uint8Array(
          value.buffer,
          value.byteOffset,
          value.byteLength,
        );
        callbacks.get(polarUuids.control)?.(bytes(240, b[0], b[1], 0, 0));
      },
      startNotifications: async (id, service, char, callback) =>
        callbacks.set(char, callback),
      stopNotifications: async (id, service, char) => callbacks.delete(char),
    };
  const bluetooth = createCapacitorBluetooth(plugin);
  await bluetooth.initialize();
  const c = await connectPolar({
    bluetooth,
    targetUserId: "participant",
    connectionId: "native-session",
    onBlock: () => {},
    onPpi: (b) => seen.push(b),
  });
  await c.startPpi();
  callbacks.get(polarUuids.data)(ppi());
  assert.equal(seen[0].source.transport, "capacitor-ble");
  assert.equal(seen[0].source.targetUserId, "participant");
  assert.equal(seen[0].intervalMs[0], 800);
  await c.stopPpi();
  await c.close();
  await bluetooth.close();
  assert.equal(c.closed, true);
});
test("tagged ECG streams retain contact/impedance/pacing evidence and never relabel unknown native fields as volts", async () => {
  const f = fixture(),
    c = await f.connect();
  await c.start({ measurement: "ecg", sampleRateHz: 10 });
  for (const type of [1, 2, 3])
    f.data.emit(
      frame(
        0,
        type,
        type === 3 ? [0, 0, 128, 255, 255, 127, 255] : [255, 255, 255],
        BigInt(2000000000 + type * 100000000),
      ),
    );
  assert.equal(f.blocks.length, 3);
  assert.equal(
    f.blocks[0].channels.find((x) => x.key === "contactImpedanceCode")
      .values[0],
    3,
  );
  assert.equal(
    f.blocks[1].channels.find((x) => x.key === "paceDataTag").values[0],
    7,
  );
  assert.deepEqual(
    f.blocks[2].channels.map((x) => x.unit),
    ["count", "count", "code"],
  );
  for (const type of [1, 2, 3])
    assert.throws(() => decodePolarPacket(frame(0, type, [1, 2])));
  await c.close();
});
