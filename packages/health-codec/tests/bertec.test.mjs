import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeBertecDeviceInfo,
  decodeBertecFrames,
  validateBertecMetadata,
  bertecSourceDevice,
  BertecError,
  bertecProfile,
  bertecLayout,
} from "../dist/local/bertec.js";
import { createHealthApi } from "../dist/api/index.js";
import { reference, source, metadataInput } from "./fixtures/bertec.mjs";
const bytes = (v) => new Uint8Array(Buffer.from(v, "base64")),
  metadata = () => ({
    ...metadataInput(),
    devices: reference.infos.map((v, index) =>
      decodeBertecDeviceInfo(bytes(v), { profile: bertecProfile, index }),
    ),
  }),
  code = (c) => (e) => e instanceof BertecError && e.code === c;
function link() {
  let closed = false;
  return {
    get closed() {
      return closed;
    },
    metadata,
    async read() {
      return {
        source,
        receivedTimeMs: 1700000000000,
        sequence: 0,
        packet: decodeBertecFrames(bytes(reference.batch), metadata()),
      };
    },
    command: async () => 0n,
    async close() {
      closed = true;
      return {
        forced: false,
        streamStopped: true,
        acquisitionStopped: true,
        handleClosed: true,
      };
    },
  };
}
const opts = (c) => ({
  source,
  serialNumbers: ["FIX-A", "FIX-B"],
  connect: () => c,
});
test("independent struct vectors verify both DeviceInfo records and pack8 offsets", () => {
  assert.equal(bertecLayout.deviceInfoBytes, reference.layout.deviceInfo);
  const m = metadata();
  assert.deepEqual(
    m.devices.map((d) => d.serial),
    reference.expected.serials,
  );
  assert.deepEqual(
    m.devices.map((d) => d.channelCount),
    [6, 32],
  );
  assert.equal(m.devices[0].firmwareVersion, 0xf123);
  assert.equal(m.devices[0].channelNames[5], "MZ");
  assert.equal(m.devices[1].channelNames[31], "P31");
  assert.equal(m.devices[1].has64BitTimestamp, false);
});
test("five independent vectors preserve exact UInt64 clocks and native IEEE words", () => {
  const input = bytes(reference.batch),
    b = decodeBertecFrames(input, metadata());
  input.fill(0);
  assert.equal(b.rows, 3);
  assert.deepEqual(
    [...b.devices[0].frameCounters],
    [0xfffffffffffffffen, 0xffffffffffffffffn, 0n],
  );
  assert.equal(b.devices[0].timestamps[0], 0xffffffffffffffffn);
  assert.equal(b.devices[1].timestamps[0], 1n);
  assert.ok(Object.is(b.devices[0].channels[0].values[0], -0));
  assert.ok(Number.isNaN(b.devices[0].channels[1].values[0]));
  assert.equal(b.devices[0].channels[2].values[0], Infinity);
  assert.deepEqual([...b.devices[0].channels[1].finite], [0, 1, 1]);
  assert.equal(new DataView(b.raw.buffer).getUint32(16, true), 0x7fc01234);
});
test("known exact frame/count/channel bounds reject truncation,trailing data and drift", () => {
  const m = metadata(),
    b = bytes(reference.batch);
  for (const data of [
    b.slice(1),
    b.slice(0, -1),
    new Uint8Array(0),
    new Uint8Array(b.length + 1),
    new Uint8Array((8 + 168 * 2) * 257),
  ])
    assert.throws(() => decodeBertecFrames(data, m), BertecError);
  const n = b.slice();
  new DataView(n.buffer).setInt32(0, 3, true);
  assert.throws(() => decodeBertecFrames(n, m), code("format"));
  const c = b.slice();
  new DataView(c.buffer).setInt32(8, 7, true);
  assert.throws(() => decodeBertecFrames(c, m), code("format"));
});
test("DeviceInfo invalid count,bool,size and unknown ABI profile fail explicitly", () => {
  const raw = bytes(reference.infos[0]);
  for (const change of [
    (b) => (b[80] = 2),
    (b) => new DataView(b.buffer).setInt32(76, 33, true),
  ]) {
    const b = raw.slice();
    change(b);
    assert.throws(
      () => decodeBertecDeviceInfo(b, { profile: bertecProfile, index: 0 }),
      code("format"),
    );
  }
  assert.throws(
    () =>
      decodeBertecDeviceInfo(raw.slice(1), {
        profile: bertecProfile,
        index: 0,
      }),
    code("format"),
  );
  assert.throws(
    () => decodeBertecDeviceInfo(raw, { profile: "legacy", index: 0 }),
    code("unsupported"),
  );
});
test("metadata binds exact serial set and uses raw fields as the authority", () => {
  const m = metadata();
  m.devices[0].has64BitTimestamp = false;
  const checked = validateBertecMetadata(m, ["FIX-B", "FIX-A"]);
  assert.equal(checked.devices[0].has64BitTimestamp, true);
  assert.throws(
    () => validateBertecMetadata(m, ["FIX-A", "missing"]),
    code("ownership"),
  );
  assert.throws(
    () => validateBertecMetadata(m, ["FIX-A", "FIX-A"]),
    code("ownership"),
  );
  m.control.size = 20;
  assert.throws(
    () => validateBertecMetadata(m, ["FIX-A", "FIX-B"]),
    code("format"),
  );
});
test("registration is inert;explicit force/torque preserve all raw channels and host unit provenance", async () => {
  const c = link(),
    m = {
      force: [{ serial: "FIX-A", channel: 2, unit: "N", axis: "z" }],
      torque: [{ serial: "FIX-B", channel: 3, unit: "N*m", axis: "x" }],
    },
    definition = bertecSourceDevice(m, opts(c));
  m.force[0].unit = "wrong";
  const d = createHealthApi({ d: definition }).device("d");
  await d.start({ source: { targetUserId: "spoof" } });
  const f = await d.getForce();
  assert.equal(f.status, "ok");
  assert.equal(f.data.force.channels[0].unit, "N");
  assert.equal(f.data.force.channels[0].hardwareTimestamp, true);
  assert.equal(f.data.force.channels[0].timestamps[0], 0xffffffffffffffffn);
  assert.equal(f.raw.packet.devices[1].channels.length, 32);
  const t = await d.getTorque();
  assert.equal(t.data.torque.channels[0].values[0], 203);
  assert.equal(t.data.torque.channels[0].hardwareTimestamp, false);
  await d.disconnect();
});
test("full activity exposes all devices/channels without unit or coordinate inference", async () => {
  const d = createHealthApi({
    d: bertecSourceDevice({ activity: true }, opts(link())),
  }).device("d");
  await d.start({});
  const r = await d.getActivity();
  assert.equal(r.data.activity.devices.length, 2);
  assert.equal(r.data.activity.devices[1].channels[31].values[2], 251);
  assert.equal("unit" in r.data.activity.devices[1].channels[0], false);
  await d.disconnect();
});
test("events retain per-device hardware-versus-SDK clock identity and pin status,without invented edges", async () => {
  const d = createHealthApi({
    d: bertecSourceDevice({ events: true }, opts(link())),
  }).device("d");
  await d.start({});
  const e = await d.getEvents();
  assert.equal(e.status, "ok");
  const batch = e.data.events;
  assert.equal(batch.data.events.length, 6);
  assert.match(batch.data.events[0].clock.clockId, /hardware-timestamp$/);
  assert.match(batch.data.events[3].clock.clockId, /sdk-timestamp$/);
  assert.equal(batch.data.events[0].code.value, "129:255");
  assert.equal(batch.raw[0], e.raw);
  await d.disconnect();
});
test("profile snapshot never consumes the native sample cursor", async () => {
  const c = link();
  let reads = 0;
  const original = c.read;
  c.read = () => {
    reads++;
    return original();
  };
  const d = createHealthApi({
    d: bertecSourceDevice({ profile: true }, opts(c)),
  }).device("d");
  await d.start({});
  const p = await d.getProfile();
  assert.equal(p.data.profile.devices[0].serial, "FIX-A");
  assert.equal(reads, 0);
  p.data.profile.devices[0].raw.fill(0);
  assert.equal((await d.getProfile()).data.profile.devices[0].raw[0], 0x23);
  await d.disconnect();
});
test("invalid/duplicate bindings and unsupported generic metrics fail inertly", () => {
  for (const map of [
    { force: [] },
    { force: [{ serial: "other", channel: 0, unit: "N" }] },
    { force: [{ serial: "FIX-A", channel: 32, unit: "N" }] },
    { force: [{ serial: "FIX-A", channel: 0, unit: "" }] },
    {
      force: [
        { serial: "FIX-A", channel: 0, unit: "N" },
        { serial: "FIX-A", channel: 0, unit: "N" },
      ],
    },
    { eeg: true },
  ])
    assert.throws(() => bertecSourceDevice(map, opts(link())), BertecError);
});
test("out-of-range selected native channel fails setup and closes its session", async () => {
  const c = link(),
    d = createHealthApi({
      d: bertecSourceDevice(
        { force: [{ serial: "FIX-A", channel: 7, unit: "N" }] },
        opts(c),
      ),
    }).device("d");
  await assert.rejects(d.start({}));
  assert.equal(c.closed, true);
});
test("host readings cannot replace pinned owner/source identity", async () => {
  const c = link(),
    read = c.read;
  c.read = async () => ({
    ...(await read()),
    source: { ...source, targetUserId: "other" },
  });
  const d = createHealthApi({
    d: bertecSourceDevice({ activity: true }, opts(c)),
  }).device("d");
  await d.start({});
  const r = await d.getActivity();
  assert.notEqual(r.status, "ok");
  await d.disconnect();
});
