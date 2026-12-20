import test from "node:test";
import assert from "node:assert/strict";
import {
  connectMendi,
  mendiDevice,
  decodeMendiMessage,
  encodeMendiCommand,
  requestMendiDevice,
  mendiProtocol,
} from "../dist/local/mendi.js";
import { createHealthApi } from "../dist/api/index.js";
import { createCapacitorBluetooth } from "../dist/local/capacitor.js";
import { mendiGattFixture } from "./fixtures/mendi-gatt.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0));
const codes = (code) => (e) => e?.code === code;
test("selected identity is checked before subscriptions or writes;constructor remains inert", async () => {
  const f = mendiGattFixture(),
    def = mendiDevice(f.options);
  assert.equal(f.state.connects, 0);
  const d = createHealthApi({ head: def }).device("head");
  await d.start({});
  const c = d.api.connection();
  assert.equal(c.identity.firmware, "fixture-v4");
  assert.equal(
    new TextDecoder().decode(c.identity.hardwareBytes),
    "fixture-hw",
  );
  assert.deepEqual(f.state.reads, ["firmware", "hardware"]);
  assert.deepEqual(f.state.starts, []);
  assert.deepEqual(f.state.writes, []);
  await d.disconnect();
  assert.equal(c.closed, true);
  assert.equal((await c.close()).linkClosed, true);
});
test("wrong device,firmware or hardware rejects without sensor subscription/writes", async () => {
  const f = mendiGattFixture();
  await assert.rejects(
    connectMendi({
      ...f.options,
      expected: { ...f.options.expected, deviceId: "other" },
    }),
    codes("ownership"),
  );
  assert.equal(f.state.connects, 0);
  await assert.rejects(
    connectMendi({
      ...f.options,
      source: { targetUserId: "x".repeat(257), connectionId: "session" },
    }),
    codes("input"),
  );
  assert.equal(f.state.connects, 0);
  for (const key of ["firmware", "hardware"]) {
    const g = mendiGattFixture({ [key]: "wrong" });
    await assert.rejects(connectMendi(g.options), codes("identity"));
    assert.equal(g.state.starts.length, 0);
    assert.equal(g.state.writes.length, 0);
    assert.equal(g.state.connected, false);
  }
});
test("missing V4 characteristic fails closed rather than substituting another channel", async () => {
  const f = mendiGattFixture({ missing: "imu" });
  await assert.rejects(connectMendi(f.options), codes("transport"));
  assert.equal(f.state.connected, false);
  assert.equal(f.state.writes.length, 0);
});
test("all six native reads preserve exact kind,bytes,receipt clock and omitted defaults", async () => {
  const f = mendiGattFixture({
      values: {
        frame: [64, 1],
        sensor: [8, 1],
        imu: [26, 2, 0, 255],
        adc: [],
        diagnostics: [10, 0],
        calibration: [],
      },
    }),
    c = await connectMendi(f.options);
  for (const kind of Object.keys(mendiProtocol.characteristics)) {
    const r = await c.readMessage(kind);
    assert.equal(r.packet.kind, kind);
    assert.equal(r.clock.kind, "host-receipt");
    assert.equal(r.receivedTimeMs, 123.5);
    assert.equal(r.source.targetUserId, "synthetic-owner");
  }
  assert.equal(c.stats().received, 6);
  await c.close();
});
test("selected notification kinds accept valid empty ADC and never conflate diagnostics with Frame", async () => {
  const f = mendiGattFixture(),
    readings = [],
    c = await connectMendi({
      ...f.options,
      notifications: ["frame", "adc", "diagnostics"],
      onReading: (r) => {
        readings.push(r);
      },
    });
  await c.start();
  f.emit("adc", []);
  f.emit("diagnostics", [10, 3, 8, 188, 30]);
  f.emit("frame", [64, 5]);
  await tick();
  assert.deepEqual(
    readings.map((r) => r.packet.kind),
    ["adc", "diagnostics", "frame"],
  );
  assert.equal(readings[1].packet.value.adc.voltage, 3900);
  assert.equal(readings[2].packet.value.ir_l, 5);
  await c.stop();
  assert.deepEqual(f.state.starts, ["frame", "adc", "diagnostics"]);
  assert.deepEqual(f.state.stops, ["frame", "adc", "diagnostics"]);
  f.emit("frame", [64, 7]);
  assert.equal(readings.length, 3);
  await c.close();
});
test("optical enable is explicit,write-with-response and balanced by stop;no ACK inference", async () => {
  const f = mendiGattFixture(),
    c = await connectMendi({
      ...f.options,
      controls: ["optical"],
      enableOpticalOnStart: true,
    });
  await c.start();
  assert.equal(f.state.writes.length, 1);
  assert.equal(
    decodeMendiMessage("sensor", Uint8Array.from(f.state.writes[0].bytes)).value
      .read,
    true,
  );
  const receipt = await c.stop();
  assert.equal(receipt.opticalDisableWriteCompleted, true);
  assert.equal(receipt.nativeAcquisitionStopped, false);
  assert.equal(receipt.notificationsStopped, true);
  assert.equal(f.state.withoutResponse, 0);
  assert.equal(
    decodeMendiMessage("sensor", Uint8Array.from(f.state.writes[1].bytes)).value
      .read,
    false,
  );
  await c.close();
});
test("native register/calibration tools retain complete shapes and only confirm transport writes", async () => {
  const f = mendiGattFixture(),
    c = await connectMendi({
      ...f.options,
      controls: ["sensor", "imu", "calibration"],
    });
  const r = await c.sensor({ read: true, address: 255, data: 0xffffff });
  assert.deepEqual(r, {
    kind: "sensor",
    transportWriteCompleted: true,
    deviceStateConfirmed: false,
  });
  await c.imu({ read: 0, address: 128, data: Uint8Array.of(0, 255) });
  await c.calibration({
    offset_l: -127,
    offset_r: 127,
    offset_p: 0.5,
    enable: true,
    low_power_mode: false,
  });
  assert.deepEqual(
    f.state.writes.map((w) => w.kind),
    ["sensor", "imu", "calibration"],
  );
  assert.equal(f.state.withoutResponse, 0);
  assert.equal(
    decodeMendiMessage("imu", Uint8Array.from(f.state.writes[1].bytes)).value
      .data[1],
    255,
  );
  await c.close();
});
test("control grants and malformed control objects reject before writes", async () => {
  const f = mendiGattFixture(),
    c = await connectMendi(f.options);
  assert.throws(() => c.setOpticalEnabled(true), codes("ownership"));
  assert.throws(() => c.calibration({}), codes("ownership"));
  assert.equal(f.state.writes.length, 0);
  await c.close();
  for (const [kind, value] of [
    ["sensor", { read: true, address: 256, data: 0 }],
    ["sensor", { read: true, address: 1, data: 0x1000000 }],
    ["imu", { read: 11, address: 1, data: new Uint8Array() }],
    ["imu", { read: 1, address: 1, data: Uint8Array.of(1) }],
    [
      "calibration",
      {
        offset_l: Infinity,
        offset_r: 0,
        offset_p: 0,
        enable: true,
        low_power_mode: false,
      },
    ],
  ])
    assert.throws(() => encodeMendiCommand(kind, value), codes("input"));
  const input = { read: true, address: 1, data: 1 };
  Object.defineProperty(input, "data", {
    get() {
      throw Error("accessor evaluated");
    },
  });
  assert.throws(() => encodeMendiCommand("sensor", input), codes("input"));
});
test("one command operation at a time;caller mutation cannot alter encoded request", async () => {
  let release;
  const block = new Promise((r) => (release = r)),
    f = mendiGattFixture({ onWrite: () => block }),
    c = await connectMendi({ ...f.options, controls: ["imu"] });
  const data = Uint8Array.of(1, 2),
    a = c.imu({ read: 0, address: 1, data });
  data[0] = 99;
  await assert.rejects(c.readMessage("adc"), codes("busy"));
  release();
  await a;
  assert.deepEqual(
    [
      ...decodeMendiMessage("imu", Uint8Array.from(f.state.writes[0].bytes))
        .value.data,
    ],
    [1, 2],
  );
  await c.close();
});
test("sensor command ownership and disable bookkeeping use the encoded snapshot", async () => {
  let release;
  const block = new Promise((r) => (release = r)),
    f = mendiGattFixture({ onWrite: () => block }),
    c = await connectMendi({ ...f.options, controls: ["sensor", "optical"] });
  const request = { read: true, address: 0, data: 0 },
    writing = c.sensor(request);
  request.read = false;
  request.address = 5;
  release();
  await writing;
  const stopped = await c.stop();
  assert.equal(stopped.opticalDisableWriteCompleted, true);
  assert.equal(f.state.writes.length, 2);
  await c.close();
});
test("malformed notifications close rather than generating zero optical samples", async () => {
  const f = mendiGattFixture(),
    errors = [],
    c = await connectMendi({
      ...f.options,
      onError: (e) => errors.push(e.code),
    });
  await c.start();
  f.emit("frame", []);
  await tick();
  assert.equal(c.closed, true);
  assert.deepEqual(errors, ["format"]);
  assert.equal(c.stats().received, 0);
  await c.close();
});
test("notification callback credit and byte bounds fail closed without growing history", async () => {
  let release;
  const credit = new Promise((r) => (release = r)),
    f = mendiGattFixture(),
    c = await connectMendi({
      ...f.options,
      maxPendingReadings: 1,
      onReading: () => credit,
    });
  await c.start();
  f.emit("frame", [64, 1]);
  f.emit("frame", [64, 2]);
  assert.equal(c.stats().terminalCode, "capacity");
  assert.equal(c.stats().pendingReadings, 1);
  release();
  await tick();
  await c.close();
  assert.equal(c.stats().retainedBytes, 0);
  const g = mendiGattFixture(),
    d = await connectMendi({ ...g.options, maxRetainedBytes: 1 });
  await d.start();
  g.emit("frame", [64, 1]);
  assert.equal(d.stats().terminalCode, "capacity");
  await d.close();
});
test("common getters return raw counts and use one reader with awaited unsubscribe", async () => {
  const f = mendiGattFixture({
      onStart: (kind, { emit }) => {
        if (kind === "frame")
          emit(kind, [8, 1, 32, 2, 61, 0, 0, 18, 66, 64, 5, 112, 9]);
      },
    }),
    d = createHealthApi({ head: mendiDevice(f.options) }).device("head");
  await d.start({});
  const n = await d.getNirs();
  assert.equal(n.status, "ok");
  assert.equal(n.data.nirs.channels.left.ir, 5);
  assert.equal(n.data.nirs.unit, "native-count");
  assert.equal(n.raw.packet.kind, "frame");
  const p = await d.getPpg();
  assert.equal(p.data.ppg.pulse.ir, 9);
  const a = await d.getAccelerometer();
  assert.equal(a.data.accelerometer.x, 1);
  const g = await d.getGyroscope();
  assert.equal(g.data.gyroscope.ang_x, undefined);
  assert.equal(g.data.gyroscope.x, 2);
  const t = await d.getTemperature();
  assert.equal(t.data.temperature.value, 36.5);
  assert.equal(f.state.stops.length, 5);
  await d.disconnect();
});
test("ADC-only factory exposes power/events and does not expose optical getters", async () => {
  const f = mendiGattFixture({
      onStart: (kind, { emit }) => emit(kind, [8, 188, 30, 16, 1]),
    }),
    d = createHealthApi({
      head: mendiDevice({ ...f.options, notifications: ["adc"] }),
    }).device("head");
  await d.start({});
  const unsupported = await d.getNirs();
  assert.equal(unsupported.status, "unsupported");
  const r = await d.getPower();
  assert.equal(r.data.power.voltageMv, 3900);
  assert.equal(r.data.power.charging, true);
  await d.disconnect();
});
test("common setup cannot replace host device,user,pins or native controls", async () => {
  const f = mendiGattFixture(),
    d = createHealthApi({ head: mendiDevice(f.options) }).device("head");
  await assert.rejects(d.start({ deviceId: "other" }));
  assert.equal(f.state.connects, 0);
});
test("caller abort and unexpected disconnect fence callbacks and close the link", async () => {
  const a = new AbortController(),
    f = mendiGattFixture(),
    c = await connectMendi({ ...f.options, signal: a.signal });
  await c.start();
  a.abort();
  await tick();
  assert.equal(c.closed, true);
  await assert.rejects(c.readMessage("adc"), codes("aborted"));
  await c.close();
  const g = mendiGattFixture(),
    d = await connectMendi(g.options);
  await d.start();
  g.lose();
  await tick();
  assert.equal(d.closed, true);
  assert.equal(d.stats().terminalCode, "closed");
  await d.close();
});
test("operation timeout reports sanitized failure;late native work stays fenced", async () => {
  let release;
  const block = new Promise((r) => (release = r)),
    f = mendiGattFixture({ onRead: (k) => (k === "adc" ? block : undefined) }),
    c = await connectMendi({ ...f.options, timeoutMs: 20, closeTimeoutMs: 10 });
  await assert.rejects(c.readMessage("adc"), codes("timeout"));
  assert.equal(c.closed, true);
  release();
  await tick();
  await c.close();
  assert.equal(f.state.connected, false);
});
test("late native connect cannot release selected-device ownership before settlement", async () => {
  let release;
  const block = new Promise((r) => (release = r)),
    f = mendiGattFixture({ onConnect: () => block });
  await assert.rejects(
    connectMendi({ ...f.options, timeoutMs: 10, closeTimeoutMs: 5 }),
    codes("timeout"),
  );
  await assert.rejects(
    connectMendi({ ...f.options, timeoutMs: 10 }),
    codes("ownership"),
  );
  release();
  await tick();
  await tick();
  assert.equal(f.state.connected, false);
  const c = await connectMendi(f.options);
  await c.close();
});
test("common stream abort releases its reader and disconnects without later deliveries", async () => {
  const f = mendiGattFixture(),
    d = createHealthApi({ head: mendiDevice(f.options) }).device("head");
  await d.start({});
  const a = new AbortController(),
    waiting = d.getNirs({ signal: a.signal });
  await tick();
  a.abort();
  const r = await waiting;
  assert.ok(["aborted", "source-error", "closed"].includes(r.status));
  await d.disconnect();
  assert.equal(f.state.connected, false);
});
test("two selected sessions cannot lease the same active GATT device", async () => {
  const f = mendiGattFixture(),
    c = await connectMendi(f.options);
  await assert.rejects(connectMendi(f.options), codes("ownership"));
  assert.equal(c.closed, false);
  await c.close();
});
test("a failed notification stop is reported and the source disconnects", async () => {
  const f = mendiGattFixture({
      onStop: () => {
        throw Error("private vendor detail");
      },
    }),
    c = await connectMendi(f.options);
  await c.start();
  await assert.rejects(
    c.stop(),
    (e) => e.code === "transport" && !e.message.includes("private"),
  );
  assert.equal(c.closed, true);
  await c.close();
});
test("explicit chooser requests only selected service and revision access", async () => {
  const f = mendiGattFixture();
  let request;
  assert.strictEqual(
    await requestMendiDevice({
      requestDevice: async (o) => {
        request = o;
        return f.device;
      },
    }),
    f.device,
  );
  assert.deepEqual(request.filters, [{ services: [mendiProtocol.service] }]);
  assert.equal(request.optionalServices.length, 1);
});
test("existing Capacitor facade carries empty status,raw optics,write-with-response and acknowledged stop", async () => {
  const callbacks = new Map(),
    calls = { starts: 0, stops: 0, writes: 0, disconnects: 0 };
  const ble = {
    initialize: async () => {},
    isEnabled: async () => true,
    requestDevice: async () => ({ deviceId: "mendi-capacitor-fixture" }),
    connect: async () => {},
    disconnect: async () => {
      calls.disconnects++;
    },
    read: async (_id, _s, char) =>
      new DataView(
        new TextEncoder().encode(
          char.includes("2a26") ? "fixture-v4" : "fixture-hw",
        ).buffer,
      ),
    write: async () => {
      calls.writes++;
    },
    writeWithoutResponse: async () => {
      throw Error("wrong write mode");
    },
    startNotifications: async (_id, _s, char, cb) => {
      calls.starts++;
      callbacks.set(char, cb);
    },
    stopNotifications: async (_id, _s, char) => {
      calls.stops++;
      callbacks.delete(char);
    },
  };
  const adapter = createCapacitorBluetooth(ble),
    events = [];
  await adapter.initialize();
  const device = await requestMendiDevice(adapter),
    c = await connectMendi({
      device,
      expected: {
        deviceId: device.id,
        firmware: "fixture-v4",
        hardware: "fixture-hw",
      },
      source: { targetUserId: "owner", connectionId: "native-fixture" },
      notifications: ["frame", "adc"],
      controls: ["optical"],
      onReading: (r) => {
        events.push(r);
      },
    });
  await c.start();
  callbacks.get(mendiProtocol.characteristics.adc)(
    new DataView(new ArrayBuffer(0)),
  );
  callbacks.get(mendiProtocol.characteristics.frame)(
    new DataView(Uint8Array.of(64, 9).buffer),
  );
  await tick();
  assert.deepEqual(
    events.map((r) => r.packet.kind),
    ["adc", "frame"],
  );
  assert.equal(events[1].packet.value.ir_l, 9);
  await c.setOpticalEnabled(true);
  const receipt = await c.stop();
  assert.equal(receipt.notificationsStopped, true);
  assert.equal(receipt.opticalDisableWriteCompleted, true);
  await c.close();
  await adapter.close();
  assert.equal(calls.starts, 2);
  assert.equal(calls.stops, 2);
  assert.equal(calls.writes, 2);
  assert.equal(calls.disconnects, 1);
});
