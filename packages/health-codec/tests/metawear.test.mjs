import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHealthApi } from "../dist/api/index.js";
import {
  createMetaWear,
  decodeMetaWearPacket,
  createMetaWearPlan,
  encodeMetaWearRegister,
  metaWearDevice,
  MetaWearError,
  requestMetaWearDevice,
} from "../dist/local/metawear.js";
import { openCommandGatt } from "../dist/local/command-gatt.js";
import { createCapacitorBluetooth } from "../dist/local/capacitor.js";
import {
  MetaWearLink,
  metawearFakeGatt,
  source,
} from "./fixtures/metawear.mjs";
const reference = JSON.parse(
  await readFile(
    new URL("./fixtures/metawear-reference.json", import.meta.url),
    "utf8",
  ),
);
const raw = (name) =>
    Uint8Array.from(reference.find((v) => v.name === name).bytes),
  code = (c) => (e) => e instanceof MetaWearError && e.code === c;
const options = (link) => ({
  profile: "metawear-1",
  source,
  expectedDeviceId: "selected",
  openLink: () => link,
  timeoutMs: 200,
  closeTimeoutMs: 100,
});
const acquisition = {
  accelerometer: { rateHz: 100, rangeG: 4, packed: true },
  gyroscope: { rateHz: 50, rangeDps: 2000 },
  magnetometer: { rateHz: 25 },
  switch: true,
};
test("30 independently generated vectors preserve native sensors,units and wire bytes", () => {
  for (const vector of reference) {
    const input = Uint8Array.from(vector.bytes),
      p = decodeMetaWearPacket(input, vector.context);
    assert.equal(p.kind, vector.kind, vector.name);
    assert.deepEqual(Array.from(p.raw), vector.bytes);
    input.fill(0);
    assert.deepEqual(Array.from(p.raw), vector.bytes);
    if (vector.values)
      Array.from(p.values).forEach((v, i) =>
        assert.ok(Math.abs(v - vector.values[i]) < 1e-8),
      );
    if (vector.value !== undefined) assert.equal(p.value, vector.value);
  }
});
test("exact float words,negative zero and finite masks survive", () => {
  const p = decodeMetaWearPacket(raw("float-bits"));
  assert.ok(Object.is(p.values[0], -0));
  assert.ok(Number.isNaN(p.values[1]));
  assert.equal(p.values[2], Infinity);
  assert.deepEqual([...p.finite], [1, 0, 0]);
  assert.equal(new DataView(p.raw.buffer).getUint32(6, true), 0x7fc01234);
});
test("gyro register05 is unpacked BMI160 and packed BMI270;unknown context stays opaque", () => {
  assert.equal(decodeMetaWearPacket(raw("gyro-0")).kind, "register");
  assert.throws(
    () =>
      decodeMetaWearPacket(raw("gyro-0"), {
        gyroscope: { implementation: 1, rangeDps: 2000 },
      }),
    code("format"),
  );
});
test("bounded exact known lengths reject truncation/trailing data while unknown registers remain raw", () => {
  for (const vector of reference.filter((v) =>
    [
      "vector",
      "fusion",
      "scalar",
      "battery",
      "logs",
      "calibration",
      "log-clock",
      "switch",
    ].includes(v.kind),
  )) {
    assert.throws(
      () =>
        decodeMetaWearPacket(
          Uint8Array.from(vector.bytes.slice(0, -1)),
          vector.context,
        ),
      code("format"),
    );
    if (vector.bytes.length < 20)
      assert.throws(
        () =>
          decodeMetaWearPacket(
            Uint8Array.from([...vector.bytes, 0]),
            vector.context,
          ),
        code("format"),
      );
  }
  for (const n of [0, 1, 21])
    assert.throws(
      () => decodeMetaWearPacket(new Uint8Array(n)),
      code("format"),
    );
  assert.throws(
    () => decodeMetaWearPacket(Uint8Array.of(4, 128, 1)),
    code("format"),
  );
});
test("log IDs/reset epochs,unsigned tick wrap and 4-byte fragments are not merged", () => {
  const p = decodeMetaWearPacket(raw("logs"));
  assert.deepEqual(
    p.entries.map((e) => [e.loggerId, e.resetUid, e.tick]),
    [
      [31, 7, 0xffffffff],
      [0, 1, 1],
    ],
  );
  assert.deepEqual([...p.entries[0].data], [0, 0, 0, 128]);
});
test("invalid context/command input fails before hardware", () => {
  assert.throws(
    () =>
      decodeMetaWearPacket(raw("acc-1"), {
        accelerometer: { implementation: 2, rangeG: 4 },
      }),
    code("input"),
  );
  for (const args of [
    [0, 0],
    [1, 256],
    [1, 1, new Uint8Array(19)],
  ])
    assert.throws(() => encodeMetaWearRegister(...args), code("input"));
  assert.deepEqual(
    [...encodeMetaWearRegister(4, 129, Uint8Array.of(2))],
    [4, 129, 2],
  );
});
for (const variant of ["mms", "mmrl"])
  test(`${variant} discovery/config-readback/sensor headers/start/stop`, async () => {
    const link = new MetaWearLink(variant),
      c = createMetaWear({ ...options(link), acquisition });
    await c.ready;
    const m = c.metadata();
    assert.equal(m.modules.length, 21);
    assert.equal(
      m.context.accelerometer.implementation,
      variant === "mms" ? 4 : 1,
    );
    assert.ok(
      link.calls.some(
        (b) => b.join(",") === (variant === "mms" ? "3,3,168,1" : "3,3,40,5"),
      ),
    );
    assert.ok(link.calls.some((b) => b.join(",") === "19,3,39,0"));
    assert.ok(link.calls.some((b) => b.join(",") === "3,131"));
    link.emit(raw(variant === "mms" ? "acc-packed-4" : "acc-packed-1"));
    const p = await c.next();
    assert.equal(p.packet.rows, 3);
    assert.equal(p.packet.values[0], 1 / 8192);
    assert.equal(p.clock.kind, "unspecified");
    assert.equal(p.source.deviceId, "selected");
    const r = await c.close();
    assert.equal(r.stop, "unacknowledged");
    assert.equal(r.forced, false);
    assert.equal(link.closed, true);
    assert.ok(link.calls.some((b) => b.join(",") === "3,1,0"));
  });
for (const mode of ["ndof", "imu-plus", "compass", "m4g"])
  test(`firmware fusion ${mode} configures required sensors and stops algorithm first`, async () => {
    const link = new MetaWearLink(),
      c = createMetaWear({
        ...options(link),
        acquisition: {
          fusion: {
            mode,
            rangeG: 4,
            rangeDps: 500,
            outputs: ["quaternion", "euler"],
          },
        },
      });
    await c.ready;
    assert.equal(
      link.calls.some((b) => b[0] === 19 && b[1] === 3 && b.length > 2),
      ["ndof", "imu-plus"].includes(mode),
    );
    assert.equal(
      link.calls.some((b) => b[0] === 21 && b[1] === 4 && b.length > 2),
      mode !== "imu-plus",
    );
    const n = link.calls.length;
    await c.close();
    assert.deepEqual(link.calls[n], [25, 1, 0]);
    assert.deepEqual(link.calls[n + 1], [25, 3, 0, 127]);
  });
test("inert common registration,snapshotted config,getters,raw and canonical events", async () => {
  const link = new MetaWearLink(),
    a = structuredClone(acquisition),
    definition = metaWearDevice(
      {
        accelerometer: true,
        gyroscope: true,
        magnetometer: true,
        temperature: 2,
        events: true,
      },
      { ...options(link), acquisition: a },
    );
  assert.equal(link.calls.length, 0);
  a.accelerometer.rangeG = 16;
  const d = createHealthApi({ d: definition }).device("d");
  await d.start({ source: { targetUserId: "spoof" } });
  link.emit(raw("acc-packed-4"));
  const r = await d.getAccelerometer();
  assert.equal(r.status, "ok");
  assert.equal(r.data.accelerometer.countsPerUnit, 8192);
  assert.equal(r.raw.packet.raw[0], 3);
  assert.equal(r.raw.source.targetUserId, source.targetUserId);
  const temp = await d.getTemperature(),
    battery = await d.api.connection().readBattery();
  assert.equal(temp.data.temperature.value, 25);
  assert.equal(temp.data.temperature.driver, 3);
  assert.equal(battery.packet.millivolts, 4100);
  link.emit(raw("switch"));
  const e = await d.getEvents();
  assert.deepEqual(e.data.events.data.events[0].code, {
    system: "metawear/switch",
    value: 1,
  });
  assert.equal(e.data.events.data.events[0].clock.kind, "utc-ms");
  assert.equal(e.data.events.raw[0], e.raw);
  assert.equal("specific" in d, false);
  await d.disconnect();
});
test("temperature uses explicit channel index,returns signed native counts and metadata is a snapshot", async () => {
  const link = new MetaWearLink(),
    c = createMetaWear(options(link));
  await c.ready;
  const m = c.metadata();
  m.context.temperatureDrivers[0] = 255;
  m.modules[0].raw.fill(0);
  assert.equal(c.metadata().context.temperatureDrivers[0], 0);
  const r = await c.readTemperature(1);
  assert.equal(r.packet.channel, 1);
  assert.ok(link.calls.some((b) => b.join(",") === "4,129,1"));
  await assert.rejects(c.readTemperature(10), code("unsupported"));
  assert.equal(c.closed, false);
  await c.close();
});
test("readback mismatch rejects readiness before power/start", async () => {
  const link = new MetaWearLink();
  link.wrongReadback = true;
  const c = createMetaWear({
    ...options(link),
    acquisition: { accelerometer: acquisition.accelerometer },
  });
  await assert.rejects(c.ready, code("device"));
  await c.close();
  assert.equal(
    link.calls.some((b) => b.join(",") === "3,1,1"),
    false,
  );
});
test("unknown sensor implementation and absent module fail before config writes", async () => {
  const link = new MetaWearLink();
  link.modules.set(3, [99, 0]);
  const c = createMetaWear({ ...options(link), acquisition });
  await assert.rejects(c.ready, code("unsupported"));
  await c.close();
  assert.ok(link.calls.every((b) => b[1] === 128));
});
test("invalid acquisition,wrong ownership and impossible mappings fail inertly", () => {
  const link = new MetaWearLink();
  for (const a of [
    { accelerometer: { rateHz: 123, rangeG: 4 } },
    {
      fusion: {
        mode: "ndof",
        rangeG: 4,
        rangeDps: 500,
        outputs: ["quaternion"],
      },
      accelerometer: acquisition.accelerometer,
    },
    {
      fusion: {
        mode: "compass",
        rangeG: 4,
        rangeDps: 500,
        outputs: ["gravity", "gravity"],
      },
    },
  ])
    assert.throws(
      () => createMetaWear({ ...options(link), acquisition: a }),
      MetaWearError,
    );
  assert.throws(
    () => metaWearDevice({ eeg: true }, options(link)),
    code("input"),
  );
  assert.throws(
    () => metaWearDevice({ accelerometer: true }, options(link)),
    code("input"),
  );
  assert.throws(
    () => createMetaWear({ ...options(link), expectedDeviceId: "other" }),
    code("ownership"),
  );
  assert.equal(link.calls.length, 0);
});
test("queue capacity fails closed without evicting samples", async () => {
  const link = new MetaWearLink(),
    c = createMetaWear({ ...options(link), maxQueuedPackets: 2 });
  await c.ready;
  link.emit(raw("switch"));
  link.emit(raw("switch"));
  link.emit(raw("switch"));
  await assert.rejects(c.next(), code("capacity"));
  assert.equal(c.closed, true);
  await c.close();
});
test("one direct cursor and one register transaction;idle reads have no polling", async () => {
  const link = new MetaWearLink(),
    c = createMetaWear(options(link));
  await c.ready;
  const n = link.calls.length,
    p = c.next();
  await assert.rejects(c.next(), code("busy"));
  assert.equal(link.calls.length, n);
  link.emit(raw("switch"));
  await p;
  await c.close();
});
test("deadline closes and never retries the register request", async () => {
  const link = new MetaWearLink();
  link.silent.add("4:1");
  const c = createMetaWear({ ...options(link), timeoutMs: 20 });
  await c.ready;
  await assert.rejects(c.readTemperature(0), code("deadline"));
  await c.close();
  assert.equal(link.calls.filter((b) => b[0] === 4 && b[1] === 129).length, 1);
});
test("aborted setup opens nothing", async () => {
  const link = new MetaWearLink(),
    abort = new AbortController();
  abort.abort();
  const c = createMetaWear({ ...options(link), signal: abort.signal });
  await assert.rejects(c.ready, code("aborted"));
  await c.close();
  assert.equal(link.calls.length, 0);
});
test("same host link cannot be stolen or closed by another session", async () => {
  const link = new MetaWearLink(),
    a = createMetaWear(options(link));
  await a.ready;
  const b = createMetaWear(options(link));
  await assert.rejects(b.ready, code("ownership"));
  await b.close();
  assert.equal(link.closed, false);
  await a.close();
});
test("GATT chooser uses service filter and explicit Device Information grant", async () => {
  let request;
  await requestMetaWearDevice({
    async requestDevice(v) {
      request = v;
      return metawearFakeGatt().device;
    },
  });
  assert.equal(
    request.filters[0].services[0],
    "326a9000-85cb-9195-d9dd-464cfbbae75a",
  );
  assert.equal(request.optionalServices.length, 2);
});
test("actual shared structural GATT route prefers writeWithoutResponse and reads identity", async () => {
  const fake = metawearFakeGatt(),
    c = createMetaWear({
      ...options(fake.link),
      openLink: undefined,
      device: fake.device,
      source: { ...source, transport: "capacitor-bluetooth" },
      acquisition: { accelerometer: acquisition.accelerometer },
    });
  await c.ready;
  assert.equal(fake.response.started, 1);
  fake.link.emit(raw("acc-packed-4"));
  assert.equal((await c.next()).packet.rows, 3);
  assert.equal((await c.readIdentity("firmware")).text, "1.7.2");
  assert.throws(() => c.readIdentity("constructor"), code("input"));
  await c.close();
  assert.equal(fake.gatt.connected, false);
});
test("shared GATT rejects duplicate physical ownership", async () => {
  const fake = metawearFakeGatt(),
    a = openCommandGatt(
      {
        device: fake.device,
        expectedDeviceId: "selected",
        protocol: {
          service: "s",
          command: "c",
          response: "326a9006",
          maxWriteBytes: 20,
          maxNotifyBytes: 20,
        },
        Error: MetaWearError,
      },
      new AbortController().signal,
      () => {},
    );
  await a.ready;
  assert.throws(
    () =>
      openCommandGatt(
        {
          device: fake.device,
          expectedDeviceId: "selected",
          protocol: {
            service: "s",
            command: "c",
            response: "r",
            maxWriteBytes: 20,
            maxNotifyBytes: 20,
          },
          Error: MetaWearError,
        },
        new AbortController().signal,
        () => {},
      ),
    code("ownership"),
  );
  await a.close();
});
test("native writes require an idle plan,make ACK uncertainty explicit and retain unknown responses", async () => {
  const link = new MetaWearLink(),
    c = createMetaWear(options(link));
  await c.ready;
  assert.deepEqual(await c.writeRegister(2, 1, Uint8Array.of(1)), {
    outcome: "unacknowledged",
  });
  link.emit(raw("unknown"));
  assert.equal((await c.next()).packet.kind, "register");
  await c.close();
  const l = new MetaWearLink(),
    a = createMetaWear({ ...options(l), acquisition });
  await a.ready;
  await assert.rejects(
    a.writeRegister(3, 3, Uint8Array.of(0, 0)),
    code("busy"),
  );
  assert.equal(a.closed, false);
  await a.close();
});
test("existing Capacitor adapter carries the same sensor protocol without vendor SDK", async () => {
  const link = new MetaWearLink();
  let notify;
  const native = {
    initialize: async () => {},
    isEnabled: async () => true,
    requestDevice: async () => ({
      deviceId: "selected",
      name: "MetaWear fixture",
    }),
    connect: async () => {},
    disconnect: async () => {},
    read: async () => new DataView(new ArrayBuffer(0)),
    write: async (_d, _s, _u, b) =>
      link.write(new Uint8Array(b.buffer, b.byteOffset, b.byteLength)),
    writeWithoutResponse: async (_d, _s, _u, b) =>
      link.write(new Uint8Array(b.buffer, b.byteOffset, b.byteLength)),
    startNotifications: async (_d, _s, _u, cb) => {
      notify = cb;
    },
    stopNotifications: async () => {},
  };
  await link.subscribe((bytes) =>
    notify(new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)),
  );
  const bluetooth = createCapacitorBluetooth(native);
  await bluetooth.initialize();
  const device = await requestMetaWearDevice(bluetooth);
  const c = createMetaWear({
    ...options(link),
    openLink: undefined,
    device,
    acquisition: { accelerometer: acquisition.accelerometer },
  });
  await c.ready;
  link.emit(raw("acc-packed-4"));
  assert.equal((await c.next()).packet.rows, 3);
  await c.close();
  await bluetooth.close();
});
test("late open is closed after setup deadline without issuing commands", async () => {
  const link = new MetaWearLink();
  let release;
  const opening = new Promise((resolve) => (release = resolve));
  const c = createMetaWear({
    ...options(link),
    openLink: () => opening,
    timeoutMs: 10,
    closeTimeoutMs: 10,
  });
  await assert.rejects(c.ready, code("deadline"));
  const report = await c.close();
  assert.equal(report.forced, true);
  release(link);
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(link.closed, true);
  assert.equal(link.calls.length, 0);
});
test("close that lies about closing the host link retains ownership", async () => {
  const link = new MetaWearLink();
  link.close = async () => ({ forced: false });
  const c = createMetaWear(options(link));
  await c.ready;
  assert.equal((await c.close()).forced, true);
  const other = createMetaWear(options(link));
  await assert.rejects(other.ready, code("ownership"));
  await other.close();
});
test("native acquisition abort sends best-effort selected stop and rejects waiting reader", async () => {
  const link = new MetaWearLink(),
    abort = new AbortController(),
    c = createMetaWear({ ...options(link), acquisition, signal: abort.signal });
  await c.ready;
  const waiting = c.next();
  abort.abort();
  await assert.rejects(waiting, code("aborted"));
  assert.equal((await c.close()).stop, "unacknowledged");
  assert.equal(link.closed, true);
});
test("a hung native write returns a bounded close report and keeps the link owned until completion", async () => {
  const link = new MetaWearLink(),
    c = createMetaWear({ ...options(link), timeoutMs: 15, closeTimeoutMs: 10 });
  await c.ready;
  const original = link.write.bind(link);
  let release;
  link.write = (bytes) =>
    bytes[0] === 25 && bytes[1] === 139
      ? new Promise((resolve) => (release = resolve))
      : original(bytes);
  await assert.rejects(c.readRegister(25, 11), code("deadline"));
  const report = await c.close();
  assert.equal(report.forced, true);
  assert.equal(report.pendingOperations, 1);
  const other = createMetaWear(options(link));
  await assert.rejects(other.ready, code("ownership"));
  const closeCalls=link.closeCalls;
  await other.close();
  assert.equal(link.closeCalls, closeCalls);
  release();
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(link.closed, true);
});
