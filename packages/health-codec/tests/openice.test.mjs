import test from "node:test";
import assert from "node:assert/strict";
import {
  OpenIceError,
  openIceTopics,
  openIceTypeModel,
  openIceSelection,
  openIceReaders,
  openIceConnectorXml,
  decodeOpenIceBatch,
  openIceTimeNs,
  openIceDevice,
} from "../dist/clinical/openice.js";
import { createHealthApi } from "../dist/api/index.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
const selection = (overrides) =>
  openIceSelection({
    domainId: 211,
    partitions: ["codec-synthetic"],
    uniqueDeviceIdentifier: "synthetic-udi",
    readers: {
      heartRate: {
        topic: "Numeric",
        metricIds: ["MDC_ECG_HEART_RATE"],
        instanceIds: [7],
      },
    },
    ...overrides,
  });
const info = {
  valid_data: true,
  source_timestamp: "1700000000123456789",
  reception_timestamp: "1700000000987654321",
  sample_identity: {
    writer_guid: Array.from({ length: 16 }, (_, i) => i),
    sequence_number: "9007199254740993",
  },
  related_sample_identity: null,
  instance_state: "ALIVE",
  view_state: "NEW",
  sample_state: "NOT_READ",
};
const key = {
  unique_device_identifier: "synthetic-udi",
  metric_id: "MDC_ECG_HEART_RATE",
  vendor_metric_id: "fixture-native",
  instance_id: 7,
  unit_id: "MDC_DIM_BEAT_PER_MIN",
};
const nativeTime = { sec: 1700000000, nanosec: 123456789 };
const numeric = () => ({
  reader: "heartRate",
  topic: "Numeric",
  samples: [
    {
      info: structuredClone(info),
      data: {
        ...key,
        value: { offset: 0, length: 1 },
        device_time: nativeTime,
        presentation_time: nativeTime,
      },
      keys: null,
    },
  ],
});
const body = (value) => {
  const b = Buffer.alloc(4);
  b.writeFloatLE(value);
  return b;
};
const error = (code) => (e) =>
  e instanceof OpenIceError &&
  e.code === code &&
  !e.message.includes("synthetic");

test("all pinned definitions and13 read-only topic names are inspectable without an SDK", () => {
  assert.equal(Object.keys(openIceTypeModel.definitions).length, 39);
  assert.equal(openIceTopics.length, 13);
  assert.ok(Object.isFrozen(openIceTypeModel.definitions.Numeric.fields));
  assert.ok(!openIceTopics.includes("InfusionObjective"));
  assert.ok(!openIceTopics.includes("GlobalAlarmLimitObjective"));
  assert.deepEqual(
    openIceTypeModel.definitions.SampleArray.fields
      .filter((x) => x.key)
      .map((x) => x.name),
    [
      "unique_device_identifier",
      "metric_id",
      "vendor_metric_id",
      "instance_id",
      "unit_id",
      "frequency",
    ],
  );
});
test("selection is frozen,cloned and explicit;default network is loopback with bounded caches", () => {
  const metrics = ["MDC_ECG_HEART_RATE"],
    s = selection({
      readers: { heartRate: { topic: "Numeric", metricIds: metrics } },
    });
  metrics.push("other");
  assert.deepEqual(s.readers.heartRate.metricIds, ["MDC_ECG_HEART_RATE"]);
  assert.deepEqual(s.peers, ["127.0.0.1"]);
  assert.deepEqual(s.interfaces, ["127.0.0.1"]);
  assert.equal(s.maxCacheSamples, 64);
  assert.equal(s.maxInstances, 16);
  assert.ok(Object.isFrozen(s.readers.heartRate));
});
test("generated XML uses exact DDS registered type names,bounded queues,literal filters and only selected readers", () => {
  const xml = openIceConnectorXml(
    selection({
      readers: {
        events: { topic: "PatientAlert" },
        technical: { topic: "TechnicalAlert" },
        heartRate: { topic: "Numeric", metricIds: ["MDC_ECG_HEART_RATE"] },
      },
    }),
  );
  assert.equal((xml.match(/register_type name="ice::Alert"/g) ?? []).length, 1);
  assert.ok(
    xml.includes('topic name="Numeric" register_type_ref="ice::Numeric"'),
  );
  assert.ok(xml.includes("max_samples>64<"));
  assert.ok(xml.includes("KEEP_ALL_HISTORY_QOS"));
  assert.ok(xml.includes("unique_device_identifier = %0"));
  assert.ok(xml.includes("metric_id = %1"));
  assert.ok(xml.includes("<multicast_receive_addresses/>"));
  assert.ok(xml.includes("<accept_unknown_peers>false"));
  assert.ok(!xml.includes("<publisher"));
  assert.ok(!xml.includes("InfusionObjective"));
  assert.ok(!xml.includes("<include"));
  assert.ok(!xml.includes("schemaLocation"));
});
test("filter quotes/XML characters remain parameters and cannot alter the fixed expression", () => {
  const xml = openIceConnectorXml(
    selection({ uniqueDeviceIdentifier: "a' OR '1'='1<&" }),
  );
  assert.ok(xml.includes("unique_device_identifier = %0"));
  assert.ok(
    xml.includes(
      "&apos;&apos; OR &apos;&apos;1&apos;&apos;=&apos;&apos;1&lt;&amp;",
    ),
  );
  assert.ok(!xml.includes("unique_device_identifier = 'a"));
});
for (const [name, change] of [
  ["implicit domain", { domainId: undefined }],
  ["domain range", { domainId: 233 }],
  ["partitions missing", { partitions: [] }],
  ["wildcard partition", { partitions: ["*"] }],
  ["macro", { partitions: ["$(SECRET)"] }],
  ["missing UDI", { uniqueDeviceIdentifier: "" }],
  ["non Latin UDI", { uniqueDeviceIdentifier: "測定" }],
  ["multicast peer", { peers: ["239.1.1.1"] }],
  ["URL peer", { peers: ["https://example.invalid"] }],
  ["unrestricted interface", { interfaces: ["0.0.0.0"] }],
  ["cache bound", { maxCacheSamples: 257 }],
  ["instance bound", { maxInstances: 65 }],
  [
    "Patient association missing",
    { readers: { patient: { topic: "Patient" } } },
  ],
  ["control topic", { readers: { pump: { topic: "InfusionObjective" } } }],
  [
    "metric filter on wrong topic",
    { readers: { identity: { topic: "DeviceIdentity", metricIds: ["x"] } } },
  ],
  [
    "empty filter",
    { readers: { heartRate: { topic: "Numeric", metricIds: [] } } },
  ],
  ["invalid reader name", { readers: { "x::y": { topic: "Numeric" } } }],
  [
    "duplicate selector",
    { readers: { heartRate: { topic: "Numeric", metricIds: ["x", "x"] } } },
  ],
])
  test("invalid selection rejected: " + name, () =>
    assert.throws(() => selection(change), error("input")),
  );
test("patient MRN selection and TimeSync source/recipient filtering remain independent", () => {
  const xml = openIceConnectorXml(
    selection({
      patientMrn: "synthetic-mrn",
      readers: { patient: { topic: "Patient" }, clock: { topic: "TimeSync" } },
    }),
  );
  assert.ok(xml.includes("mrn = %0"));
  assert.ok(
    xml.includes("(heartbeat_source = %0 OR heartbeat_recipient = %0)"),
  );
  assert.ok(xml.includes("synthetic-mrn"));
  assert.throws(
    () => selection({ patientMrn: "longer-than-sixteen-characters" }),
    error("input"),
  );
});
test("timestamp profiles are explicit and preserve native field layouts without relaxed type matching", () => {
  const read = { clock: { topic: "TimeSync" }, patient: { topic: "Patient" } };
  const idl = openIceConnectorXml(
      selection({ readers: read, patientMrn: "synthetic-mrn" }),
    ),
    published = openIceConnectorXml(
      selection({
        readers: read,
        patientMrn: "synthetic-mrn",
        wireProfile: "published-xml",
      }),
    );
  assert.ok(idl.includes('struct name="Time_t" extensibility="final"'));
  assert.ok(published.includes('struct name="Time_t" nested="true"'));
  assert.ok(idl.includes('struct name="Patient">'));
  assert.ok(!idl.includes("ignore_type_consistency"));
  assert.throws(() => selection({ wireProfile: "auto" }), error("input"));
});
test("numeric native snapshot retains exact DDS clocks/identity and float32 values", () => {
  const r = decodeOpenIceBatch(numeric(), body(72.5), selection()),
    sample = r.samples[0];
  assert.equal(sample.data.value, 72.5);
  assert.equal(sample.info.source_timestamp, 1700000000123456789n);
  assert.equal(sample.info.sample_identity.sequence_number, 9007199254740993n);
  assert.deepEqual({ ...sample.data.device_time }, nativeTime);
  assert.ok(Object.isFrozen(sample.data));
  for (const n of [NaN, Infinity, -Infinity, -0]) {
    const row = decodeOpenIceBatch(numeric(), body(n)).samples[0];
    assert.ok(Object.is(row.data.value, n));
  }
});
test("waveforms decode bulk binary into owned Float32Array with exact sample order and native end timestamp", () => {
  const raw = Buffer.alloc(16);
  [1 / 3, -0, Infinity, NaN].forEach((n, i) => raw.writeFloatLE(n, i * 4));
  const meta = {
    reader: "ecg",
    topic: "SampleArray",
    samples: [
      {
        info,
        data: {
          ...key,
          frequency: 250,
          values: { offset: 0, length: 4 },
          device_time: nativeTime,
          presentation_time: nativeTime,
        },
        keys: null,
      },
    ],
  };
  const r = decodeOpenIceBatch(meta, raw),
    data = r.samples[0].data;
  assert.ok(data.values instanceof Float32Array);
  assert.equal(data.values[0], Math.fround(1 / 3));
  assert.ok(Object.is(data.values[1], -0));
  assert.equal(data.values[2], Infinity);
  assert.ok(Number.isNaN(data.values[3]));
  raw.fill(0);
  assert.equal(data.values[0], Math.fround(1 / 3));
  assert.equal(openIceTimeNs(data.device_time), 1700000000123456789n);
});
test("dispose/unregister remain metadata events;only disposed keys are decoded,never stale values", () => {
  const record = {
    reader: "heartRate",
    topic: "Numeric",
    samples: [
      {
        info: {
          ...info,
          valid_data: false,
          instance_state: "NOT_ALIVE_DISPOSED",
        },
        data: null,
        keys: key,
      },
      {
        info: {
          ...info,
          valid_data: false,
          instance_state: "NOT_ALIVE_NO_WRITERS",
        },
        data: null,
        keys: null,
      },
    ],
  };
  const r = decodeOpenIceBatch(record, new Uint8Array(), selection());
  assert.equal(r.samples[0].keys.metric_id, key.metric_id);
  assert.equal(r.samples[0].data, null);
  assert.equal(r.samples[1].keys, null);
  assert.equal(r.samples[1].info.valid_data, false);
  record.samples[1].keys = key;
  assert.throws(
    () => decodeOpenIceBatch(record, new Uint8Array()),
    error("schema"),
  );
});
test("strict native time validation never rewrites noncanonical fields or assumes synchronization", () => {
  const record = numeric();
  record.samples[0].data.device_time = { sec: -1, nanosec: -1 };
  const r = decodeOpenIceBatch(record, body(1));
  assert.equal(r.samples[0].data.device_time.nanosec, -1);
  assert.throws(
    () => openIceTimeNs(r.samples[0].data.device_time),
    error("schema"),
  );
  assert.equal(openIceTimeNs({ sec: -1, nanosec: 999999999 }), -1n);
});
test("DDS and sample filters are checked again at the gateway boundary", () => {
  for (const [field, value] of [
    ["unique_device_identifier", "wrong"],
    ["metric_id", "wrong"],
    ["instance_id", 99],
  ]) {
    const r = numeric();
    r.samples[0].data[field] = value;
    assert.throws(
      () => decodeOpenIceBatch(r, body(1), selection()),
      error("schema"),
    );
  }
  assert.throws(
    () =>
      decodeOpenIceBatch(
        numeric(),
        body(1),
        selection({ readers: { other: { topic: "Numeric" } } }),
      ),
    error("schema"),
  );
});
for (const [name, change] of [
  ["missing field", (r) => delete r.samples[0].data.unit_id],
  ["extra field", (r) => (r.samples[0].data.unknown = 1)],
  ["oversize ID", (r) => (r.samples[0].data.metric_id = "x".repeat(65))],
  ["invalid int32", (r) => (r.samples[0].data.instance_id = 2147483648)],
  [
    "unsafe clock coercion",
    (r) => (r.samples[0].info.source_timestamp = 1700000000123456789),
  ],
  [
    "overflow clock",
    (r) => (r.samples[0].info.source_timestamp = "9223372036854775808"),
  ],
  [
    "unknown lifecycle",
    (r) => (r.samples[0].info.instance_state = "DISCONNECTED"),
  ],
  ["float offset", (r) => (r.samples[0].data.value.offset = 4)],
  ["float count", (r) => (r.samples[0].data.value.length = 2)],
  ["data on invalid sample", (r) => (r.samples[0].info.valid_data = false)],
  ["keys on valid sample", (r) => (r.samples[0].keys = key)],
])
  test("malformed snapshot rejected: " + name, () => {
    const r = numeric();
    change(r);
    assert.throws(() => decodeOpenIceBatch(r, body(1)), error("schema"));
  });
test("framing bounds reject truncation,trailing data,shared memory and accessor-bearing objects", () => {
  assert.throws(
    () => decodeOpenIceBatch(numeric(), new Uint8Array()),
    error("schema"),
  );
  assert.throws(
    () => decodeOpenIceBatch(numeric(), new Uint8Array(8)),
    error("schema"),
  );
  assert.throws(
    () =>
      decodeOpenIceBatch(numeric(), new Uint8Array(new SharedArrayBuffer(4))),
    error("schema"),
  );
  const r = numeric();
  Object.defineProperty(r, "reader", {
    get() {
      throw Error("Do not execute");
    },
  });
  assert.throws(() => decodeOpenIceBatch(r, body(1)), error("schema"));
});
test("common declared getters,streams and native connection use the same typed reader without metric guessing", async () => {
  const batch = decodeOpenIceBatch(numeric(), body(72.5));
  let closed = false;
  const called = [];
  const native = {
    readers: selection().readers,
    get closed() {
      return closed;
    },
    async take(reader, request) {
      called.push([reader, request]);
      return batch;
    },
    async matchedPublications() {
      return [];
    },
    async close() {
      closed = true;
    },
  };
  const monitor = createHealthApi({
    monitor: openIceDevice({
      readers: {
        heartRate: { topic: "Numeric", metricIds: ["MDC_ECG_HEART_RATE"] },
      },
      connect: async () => native,
    }),
  }).device("monitor");
  await monitor.setup({});
  const result = await monitor.getHeartRate({ waitMs: 100 });
  assert.equal(result.status, "ok");
  assert.equal(result.data.heartRate.samples[0].data.value, 72.5);
  assert.strictEqual(result.raw, result.data.heartRate);
  assert.equal(called[0][0], "heartRate");
  assert.strictEqual(monitor.api.connection(), native);
  assert.equal(monitor.specific, undefined);
  for await (const row of monitor.stream("heartRate", { waitMs: 100 })) {
    assert.equal(row.data.heartRate.topic, "Numeric");
    break;
  }
  await monitor.disconnect();
  assert.equal(closed, true);
});
test("shared wire roundtrip preserves all native bigint clocks,typed waveforms and lifecycle fields", () => {
  const original = decodeOpenIceBatch(numeric(), body(NaN));
  const copy = decodeHealthWire(encodeHealthWire(original));
  assert.equal(
    copy.samples[0].info.sample_identity.sequence_number,
    9007199254740993n,
  );
  assert.ok(Number.isNaN(copy.samples[0].data.value));
});
