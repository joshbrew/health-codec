import test from "node:test";
import assert from "node:assert/strict";
import {
  nirsDevice,
  validateNirsConfig,
  nirxDevice,
  artinisDevice,
} from "../dist/local/nirs.js";
import { createHealthApi } from "../dist/api/index.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
const source = {
    targetUserId: "participant",
    connectionId: "session",
    deviceId: "logical-nirs",
    transport: "lsl",
  },
  uid = "native-nirs-uid";
const config = () => ({
  uid,
  vendor: "host-declared",
  channels: [
    {
      key: "channel:0",
      quantity: "intensity",
      unit: "counts",
      wavelengthNm: 760,
      sourceId: "S1",
      detectorId: "D1",
      qualityKeys: ["channel:2"],
    },
    {
      key: "channel:1",
      quantity: "intensity",
      unit: "counts",
      wavelengthNm: 850,
      sourceId: "S1",
      detectorId: "D1",
    },
  ],
  probe: {
    lengthUnit: "mm",
    coordinateSystem: "host-declared",
    sources: [{ id: "S1", position: [0, 0, 0] }],
    detectors: [{ id: "D1", position: [30, 0, 0] }],
  },
});
const descriptor = () => ({
  id: uid,
  kind: "lsl",
  name: "Synthetic optical stream",
  sampleRateHz: 10,
  clockId: "lsl-source:" + uid,
  channels: [
    { key: "channel:0", unit: "counts", label: "S1_D1_760" },
    { key: "channel:1", unit: "counts", label: "S1_D1_850" },
    { key: "channel:2", unit: "code", label: "quality" },
  ],
  metadata: {
    uid,
    sourceId: "publisher-id",
    type: "NIRS",
    format: "double64",
    libraryVersion: 117,
    xml: "<desc>\n<channels/><vendor_extension>unchanged</vendor_extension></desc>",
  },
});
const batch = () => ({
  source,
  streamId: uid,
  sequence: 0,
  sampleRateHz: 10,
  clockId: "lsl-source:" + uid,
  timestamps: new Float64Array([100.001, 100.103]),
  channels: [
    { key: "channel:0", unit: "counts", values: new Float64Array([0, 123.5]) },
    { key: "channel:1", unit: "counts", values: new Float64Array([NaN, 456]) },
    { key: "channel:2", unit: "code", values: new Float64Array([0, 1]) },
  ],
  native: {
    bufferedSamples: 0,
    capacitySamples: 256,
    atCapacity: false,
    droppedSamples: null,
  },
});
function fixture(options = {}) {
  let reads = 0,
    closes = 0;
  const raw = options.raw ?? batch(),
    d = options.descriptor ?? descriptor(),
    connection = {
      source,
      ready: Promise.resolve({ descriptors: [d] }),
      get closed() {
        return closes > 0;
      },
      async read() {
        reads++;
        return typeof options.read === "function" ? options.read(reads) : raw;
      },
      async close() {
        closes++;
        return { forced: false };
      },
      async clockCorrection() {
        return { offsetSeconds: 0.1 };
      },
    },
    definition = nirsDevice(options.config ?? config(), {
      connect: () => connection,
      emptyPollMs: 1,
      maxEmptyPollMs: 2,
      ...options.bounds,
    });
  const device = createHealthApi({ nirs: definition }).device("nirs");
  return {
    device,
    connection,
    raw,
    d,
    get reads() {
      return reads;
    },
    get closes() {
      return closes;
    },
  };
}
test("NIRS construction is inert and snapshots explicit channels,units and probe geometry", async () => {
  let opened = 0;
  const c = config(),
    definition = nirsDevice(c, {
      connect: () => {
        opened++;
        throw Error("unused");
      },
    });
  c.channels[0].wavelengthNm = 999;
  c.probe.sources[0].position[0] = 999;
  assert.equal(opened, 0);
  assert.equal(typeof definition.getNirs, "function");
  const frozen = validateNirsConfig(config());
  assert.ok(Object.isFrozen(frozen.channels[0]));
  assert.ok(Object.isFrozen(frozen.probe.sources[0].position));
});
test("native optical arrays,timestamps,metadata and unknown/missing values remain unchanged with no waveform copies", async () => {
  const f = fixture();
  try {
    assert.equal((await f.device.setup({})).status, "ready");
    assert.equal(f.reads, 0);
    const r = await f.device.getNirs();
    assert.equal(r.status, "ok");
    assert.strictEqual(r.raw, f.raw);
    assert.strictEqual(
      r.data.nirs.channels[0].values,
      f.raw.channels[0].values,
    );
    assert.strictEqual(r.data.nirs.timestamps, f.raw.timestamps);
    assert.equal(r.data.nirs.channels[0].nirs.wavelengthNm, 760);
    assert.ok(Number.isNaN(r.data.nirs.channels[1].values[0]));
    assert.equal(r.raw.channels.length, 3);
    assert.equal(r.data.nirs.channels.length, 2);
    assert.equal(r.data.nirs.nirs.descriptor.metadata.xml, f.d.metadata.xml);
    assert.equal(r.data.nirs.nirs.config.probe.detectors[0].position[0], 30);
    assert.equal(r.raw.native.droppedSamples, null);
  } finally {
    await f.device.disconnect();
  }
});
test("native descriptor and config snapshots cannot be changed after setup", async () => {
  const c = config(),
    f = fixture({ config: c });
  await f.device.setup({});
  c.channels[0].quantity = "oxyHemoglobin";
  f.d.channels[0].label = "changed";
  const r = await f.device.getNirs();
  assert.equal(r.status, "ok");
  assert.equal(r.data.nirs.channels[0].nirs.quantity, "intensity");
  assert.equal(r.data.nirs.nirs.descriptor.channels[0].label, "S1_D1_760");
  await f.device.disconnect();
});
test("all scientific quantities stay explicit;no intensity-to-hemoglobin,OD or saturation conversion occurs", async () => {
  for (const quantity of [
    "intensity",
    "opticalDensity",
    "oxyHemoglobin",
    "deoxyHemoglobin",
    "totalHemoglobin",
    "saturation",
    "unknown",
  ]) {
    const c = config();
    c.channels = [{ key: "channel:0", quantity, unit: "counts" }];
    const f = fixture({ config: c });
    await f.device.setup({});
    const r = await f.device.getNirs();
    assert.equal(r.status, "ok");
    assert.equal(r.data.nirs.channels[0].values[1], 123.5);
    assert.equal(r.data.nirs.channels[0].nirs.quantity, quantity);
    assert.equal(r.data.nirs.channels[0].hemoglobin, undefined);
    await f.device.disconnect();
  }
});
test("invalid quantities,duplicate keys,ambiguous geometry and nonfinite wavelengths reject before opening", () => {
  for (const mutate of [
    (c) => c.channels.push({ ...c.channels[0] }),
    (c) => (c.channels[0].quantity = "EEG"),
    (c) => (c.channels[0].wavelengthNm = 0),
    (c) => (c.channels[0].wavelengthNm = Infinity),
    (c) => (c.probe.sources[0].position = [0]),
    (c) => (c.probe.sources[0].position[0] = NaN),
    (c) => (c.channels[0].sourceId = "missing"),
    (c) => c.probe.detectors.push({ ...c.probe.detectors[0] }),
    (c) => (c.channels[0].qualityKeys = ["q", "q"]),
  ]) {
    const c = config();
    mutate(c);
    assert.throws(() =>
      nirsDevice(c, {
        connect: () => {
          throw Error("must not open");
        },
      }),
    );
  }
});
test("exact native UID,one inlet and matching units/quality keys are required before ready", async () => {
  for (const mutate of [
    (d) => (d.metadata.uid = "other"),
    (d) => (d.kind = "brainflow"),
    (d) => (d.channels[0].unit = "uM"),
    (d) => (d.channels[2].key = "not-quality"),
    (d) => (d.channels[1].key = "channel:0"),
    (d) => (d.metadata.libraryVersion = undefined),
    (d) => (d.metadata.xml = 7),
  ]) {
    const d = descriptor();
    mutate(d);
    const f = fixture({ descriptor: d });
    const r = await f.device.setup({});
    assert.equal(r.status, "source-error");
    assert.equal(f.reads, 0);
    assert.equal(f.closes, 1);
  }
});
test("wrong participant,connection,stream or clock rejects the whole native batch and closes acquisition", async () => {
  for (const mutate of [
    (b) => (b.source = { ...source, targetUserId: "other" }),
    (b) => (b.source = { ...source, connectionId: "other" }),
    (b) => (b.streamId = "other"),
    (b) => (b.clockId = "other"),
    (b) => (b.sampleRateHz = 20),
  ]) {
    const b = batch();
    mutate(b);
    const f = fixture({ raw: b });
    await f.device.setup({});
    assert.equal((await f.device.getNirs()).status, "source-error");
    assert.equal(f.connection.closed, true);
  }
});
test("channel/format drift,partial columns and invalid original sample clocks cannot be mislabeled", async () => {
  for (const mutate of [
    (b) => (b.channels[0].key = "other"),
    (b) => (b.channels[0].unit = "uM"),
    (b) => (b.channels[0].values = new Float32Array(2)),
    (b) => (b.channels[0].values = new Float64Array(1)),
    (b) => (b.timestamps = new Float64Array([NaN, 2])),
  ]) {
    const b = batch();
    mutate(b);
    const f = fixture({ raw: b });
    await f.device.setup({});
    assert.equal((await f.device.getNirs()).status, "source-error");
    assert.equal(f.connection.closed, true);
  }
});
test("sample/point/pooled-buffer bounds count all raw channels,including unselected auxiliary data", async () => {
  for (const bounds of [
    { maxSamples: 1 },
    { maxPoints: 5 },
    { maxRetainedBytes: 1024 },
  ]) {
    const b = batch();
    if (bounds.maxRetainedBytes)
      b.channels[2].values = new Float64Array(new ArrayBuffer(2048), 0, 2);
    const f = fixture({ raw: b, bounds });
    await f.device.setup({});
    assert.equal((await f.device.getNirs()).status, "source-error");
    assert.equal(f.connection.closed, true);
  }
});
test("source sequence regression fails while irregular source timestamps remain untouched", async () => {
  let seq = 0;
  const f = fixture({
    read: () => {
      const b = batch();
      b.sequence = seq;
      return b;
    },
  });
  await f.device.setup({});
  assert.equal((await f.device.getNirs()).status, "ok");
  assert.equal((await f.device.getNirs()).status, "source-error");
  assert.equal(f.connection.closed, true);
});
test("normal reader return does not prefetch or stop the vendor/LSL session", async () => {
  const f = fixture({ read: (n) => ({ ...batch(), sequence: n }) });
  await f.device.setup({});
  const stream = f.device.stream("nirs");
  assert.equal((await stream.next()).value.status, "ok");
  assert.equal(f.reads, 1);
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(f.reads, 1);
  await stream.return();
  assert.equal(f.connection.closed, false);
  assert.equal((await f.device.getNirs()).status, "ok");
  await f.device.disconnect();
  assert.deepEqual(f.device.api.lastCloseResult, { forced: false });
});
test("demand-driven empty pulls back off and cancellation releases the owned source", async () => {
  let calls = 0;
  const f = fixture({
    read: () => {
      calls++;
      return null;
    },
  });
  await f.device.setup({});
  const controller = new AbortController(),
    pending = f.device.getNirs({ signal: controller.signal });
  await new Promise((r) => setTimeout(r, 8));
  controller.abort();
  assert.equal((await pending).status, "aborted");
  assert.ok(calls < 15);
  await f.device.disconnect();
  assert.equal(f.connection.closed, true);
});
test("auxiliary string streams retain embedded NUL and Unicode while optical declarations reject them", async () => {
  const d = descriptor();
  d.sampleRateHz = 0;
  d.channels = [{ key: "channel:0", unit: "code" }];
  d.metadata.format = "string";
  const b = {
      ...batch(),
      sampleRateHz: 0,
      channels: [
        {
          key: "channel:0",
          unit: "code",
          values: ["embedded\0marker", "β event"],
        },
      ],
    },
    c = {
      uid,
      channels: [{ key: "channel:0", quantity: "auxiliary", unit: "code" }],
    },
    f = fixture({ raw: b, descriptor: d, config: c });
  await f.device.setup({});
  const r = await f.device.getNirs();
  assert.equal(r.status, "ok");
  assert.strictEqual(r.raw.channels[0].values, b.channels[0].values);
  await f.device.disconnect();
  const optical = fixture({
    raw: b,
    descriptor: d,
    config: {
      uid,
      channels: [{ key: "channel:0", quantity: "intensity", unit: "code" }],
    },
  });
  await optical.device.setup({});
  assert.equal((await optical.device.getNirs()).status, "source-error");
});
test("native integer formats preserve exact counts including int64 without float coercion", async () => {
  for (const [format, Type, values] of [
    ["float32", Float32Array, [0, 1.25]],
    ["int8", Int8Array, [-128, 127]],
    ["int16", Int16Array, [-32768, 32767]],
    ["int32", Int32Array, [-2147483648, 2147483647]],
    ["int64", BigInt64Array, [9223372036854775800n, -9223372036854775800n]],
  ]) {
    const d = descriptor();
    d.channels = [d.channels[0]];
    d.metadata.format = format;
    const array = new Type(values),
      b = { ...batch(), channels: [{ ...d.channels[0], values: array }] },
      f = fixture({
        descriptor: d,
        raw: b,
        config: {
          uid,
          channels: [
            { key: "channel:0", unit: "counts", quantity: "intensity" },
          ],
        },
      });
    await f.device.setup({});
    const r = await f.device.getNirs();
    assert.equal(r.status, "ok");
    assert.strictEqual(r.data.nirs.channels[0].values, array);
    await f.device.disconnect();
  }
});
test("NIRx and Artinis convenience bindings declare provenance without guessing channel semantics", async () => {
  for (const [factory, vendor] of [
    [nirxDevice, "NIRx"],
    [artinisDevice, "Artinis"],
  ]) {
    const f = fixture(),
      device = createHealthApi({
        head: factory(config(), { connect: () => f.connection }),
      }).device("head");
    await device.setup({});
    const r = await device.getNirs();
    assert.equal(r.status, "ok");
    assert.equal(r.data.nirs.nirs.config.vendor, vendor);
    assert.equal(r.data.nirs.channels[0].nirs.quantity, "intensity");
    assert.strictEqual(device.api.connection(), f.connection);
    await device.disconnect();
  }
});
test("existing socket/HTTP encoding retains source/probe/native values without a special scientific transport", async () => {
  const f = fixture();
  await f.device.setup({});
  const r = await f.device.getNirs(),
    decoded = decodeHealthWire(encodeHealthWire(r));
  assert.equal(decoded.data.nirs.nirs.config.probe.lengthUnit, "mm");
  assert.ok(decoded.raw.timestamps instanceof Float64Array);
  assert.equal(decoded.data.nirs.channels[0].nirs.wavelengthNm, 760);
  assert.ok(Number.isNaN(decoded.data.nirs.channels[1].values[0]));
  await f.device.disconnect();
});
