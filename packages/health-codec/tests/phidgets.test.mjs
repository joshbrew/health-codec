import test from "node:test";
import assert from "node:assert/strict";
import {
  createPhidget,
  phidgetDevice,
  snapshotPhidgetEvent,
  PhidgetError,
  phidgetEvents,
} from "../dist/local/phidgets.js";
import { createHealthApi } from "../dist/api/index.js";
import { phidgetFixture } from "./fixtures/phidgets.mjs";
const code = (c) => (e) => e instanceof PhidgetError && e.code === c;
const binding = {
  force: {
    from: "voltageRatio",
    unit: "N",
    calibration: { zero: 0.001, scale: 1000 },
  },
};
test("native event snapshot preserves all scalar,unit,vector,spatial and XYZW tuple forms", () => {
  const inputs = [
    ["voltageRatio", [0.001]],
    ["voltage", [1]],
    ["current", [-0]],
    ["temperature", [NaN]],
    ["pressure", [Infinity]],
    ["sensorValue", [2, { unit: 15, name: "Force", symbol: "N" }]],
    ["accelerometer", [[1, 2, 3], 4]],
    ["gyroscope", [[1, 2, 3], 4]],
    ["magnetometer", [[1, 2, 3], 4]],
    ["spatial", [[1, 2, 3], [4, 5, 6], [7, 8, 9], 10]],
    ["quaternion", [[1, 2, 3, 4], 5]],
  ];
  for (const [event, args] of inputs) {
    const r = snapshotPhidgetEvent(event, args, 0, 1);
    assert.equal(r.event, event);
    assert.deepEqual(r.args, args);
    if (Array.isArray(args[0])) {
      args[0][0] = 99;
      assert.equal(r.args[0][0], 1);
    }
  }
});
test("malformed callback arity,vector widths,timestamps and unit payloads fail boundedly", () => {
  for (const [event, args] of [
    ["voltage", [1, 2]],
    ["spatial", [[1, 2, 3], [1, 2, 3], [], 5]],
    ["quaternion", [[1, 2, 3], 4]],
    ["accelerometer", [[1, 2, 3], NaN]],
    ["sensorValue", [1, { unit: 1, name: "x".repeat(129), symbol: "N" }]],
  ])
    assert.throws(
      () => snapshotPhidgetEvent(event, args, 0, 0),
      code("format"),
    );
});
for (const kind of Object.keys(phidgetEvents))
  test(`${kind} uses exact native class/address and explicit interval setup`, async () => {
    const f = phidgetFixture(kind),
      c = createPhidget(kind, f.options);
    await c.ready;
    try {
      const m = c.metadata();
      assert.equal(m.kind, kind);
      assert.equal(m.address.deviceSerialNumber, 123456);
      assert.equal(m.readback.dataIntervalMs, 8);
      assert.equal(f.connection().retry, false);
      assert.equal(c.nativeChannel(), f.channel());
      assert.equal(c.nativeSdk(), f.sdk);
    } finally {
      const r = await c.close();
      assert.equal(r.forced, false);
      assert.equal(r.channelClosed, true);
      assert.equal(r.transportClosed, true);
    }
  });
test("registration is inert,calibration/native values are separate and snapshots cannot be changed after registration", async () => {
  const f = phidgetFixture(),
    map = structuredClone(binding),
    definition = phidgetDevice("VoltageRatioInput", map, {
      ...f.options,
      configuration: {
        dataIntervalMs: 8,
        bridge: { enabled: true, gain: 128 },
      },
    });
  assert.equal(f.state.loads, 0);
  map.force.calibration.scale = 1;
  const d = createHealthApi({ d: definition }).device("d");
  await d.start({ source: { targetUserId: "other" } });
  try {
    f.channel().onVoltageRatioChange(0.003);
    f.channel().onVoltageRatioChange(NaN);
    const r = await d.getForce();
    assert.equal(r.status, "ok");
    assert.deepEqual([...r.data.force.nativeValues], [0.003, NaN]);
    assert.equal(r.data.force.values[0], 2);
    assert.deepEqual([...r.data.force.finite], [1, 0]);
    assert.equal(r.data.force.clock.kind, "unspecified");
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    assert.equal(r.raw.events[0].args[0], 0.003);
    assert.equal(d.api.connection().metadata().readback.bridgeGainEnum, 8);
  } finally {
    await d.disconnect();
  }
});
test("SDK converted sensor events retain UnitInfo and use sensor trigger configuration", async () => {
  const f = phidgetFixture();
  const d = createHealthApi({
    d: phidgetDevice(
      "VoltageRatioInput",
      { weight: { from: "sensorValue", unit: "kg" } },
      {
        ...f.options,
        configuration: { dataIntervalMs: 8, sensorType: 100, changeTrigger: 0 },
      },
    ),
  }).device("d");
  await d.start({});
  try {
    const unit = { unit: 6, name: "Kilogram", symbol: "kg" };
    f.channel().onSensorChange(2.5, unit);
    unit.name = "changed";
    const r = await d.getWeight();
    assert.equal(r.data.weight.values[0], 2.5);
    assert.equal(r.data.weight.nativeSensorUnits[0].name, "Kilogram");
    assert.equal(r.raw.events[0].args[1].name, "Kilogram");
    assert.equal(f.channel().sensorValueChangeTrigger, 0);
  } finally {
    await d.disconnect();
  }
});
test("spatial projection preserves simultaneous native triples and source timestamps without clock conversion", async () => {
  const f = phidgetFixture("Spatial"),
    d = createHealthApi({
      d: phidgetDevice(
        "Spatial",
        {
          accelerometer: true,
          gyroscope: true,
          magnetometer: true,
          activity: true,
          events: true,
        },
        f.options,
      ),
    }).device("d");
  await d.start({});
  try {
    f.channel().onSpatialData([1, 2, 3], [4, 5, 6], [7, 8, 9], 123.25);
    const a = await d.getAccelerometer();
    assert.deepEqual([...a.data.accelerometer.values], [1, 2, 3]);
    assert.equal(a.data.accelerometer.nativeTimestamps[0], 123.25);
    assert.equal(a.data.accelerometer.unit, "source-native");
    assert.deepEqual(a.raw.events[0].args[1], [4, 5, 6]);
    f.channel().onAlgorithmData([1, 2, 3, 4], 124);
    const full = await d.getActivity();
    assert.equal(full.data.activity.events[0].event, "quaternion");
    assert.deepEqual(full.raw.events[0].args[0], [1, 2, 3, 4]);
    f.channel().onSpatialData([1, 2, 3], [4, 5, 6], [7, 8, 9], 125);
    const e = await d.getEvents();
    assert.equal(e.data.events.data.events[0].clock.kind, "device");
    assert.equal(e.data.events.data.events[0].clock.value, 125);
    assert.equal(e.data.events.raw[0], e.raw);
  } finally {
    await d.disconnect();
  }
});
test("profile reads do not consume the native event cursor and metadata is an owned copy", async () => {
  const f = phidgetFixture(),
    d = createHealthApi({
      d: phidgetDevice(
        "VoltageRatioInput",
        { profile: true, activity: true },
        f.options,
      ),
    }).device("d");
  await d.start({});
  try {
    f.channel().onVoltageRatioChange(1);
    const p = await d.getProfile();
    p.data.profile.address.channel = 99;
    assert.equal((await d.getProfile()).data.profile.address.channel, 0);
    assert.equal(d.api.connection().stats().queued, 1);
  } finally {
    await d.disconnect();
  }
});
test("SDK interval rounding and foreign/changed identity reject setup before interpreted data", async () => {
  for (const key of ["roundInterval", "wrongAddress", "foreignConnection"]) {
    const f = phidgetFixture();
    f.state[key] = true;
    const c = createPhidget("VoltageRatioInput", f.options);
    await assert.rejects(c.ready, (e) =>
      ["device", "ownership"].includes(e.code),
    );
    await c.close();
    assert.equal(f.channel().isOpen, false);
    assert.equal(f.connection().connected, false);
  }
});
test("one physical selection cannot be acquired twice even with reordered address keys", async () => {
  const f = phidgetFixture(),
    c = createPhidget("VoltageRatioInput", f.options);
  await c.ready;
  try {
    assert.throws(
      () =>
        createPhidget("VoltageRatioInput", {
          ...f.options,
          address: {
            channel: 0,
            hubPort: 0,
            isHubPortDevice: false,
            deviceSerialNumber: 123456,
          },
        }),
      code("ownership"),
    );
  } finally {
    await c.close();
  }
});
test("unsupported/mismatched mappings and uncalibrated electrical assignments fail inertly", () => {
  const f = phidgetFixture();
  for (const map of [
    { force: { from: "voltageRatio", unit: "N" } },
    { force: { from: "temperature", unit: "N" } },
    {
      force: {
        from: "voltageRatio",
        unit: "N",
        calibration: { zero: 0, scale: 0 },
      },
    },
    { accelerometer: true },
    { audio: true },
  ])
    assert.throws(
      () => phidgetDevice("VoltageRatioInput", map, f.options),
      code("input"),
    );
  assert.equal(f.state.loads, 0);
});
test("event ring drains bounded batches in order without silent loss or extra polling", async () => {
  const f = phidgetFixture(),
    c = createPhidget("VoltageRatioInput", {
      ...f.options,
      maxQueuedEvents: 4,
      batchEvents: 2,
    });
  await c.ready;
  try {
    for (let i = 0; i < 4; i++) f.channel().onVoltageRatioChange(i);
    assert.deepEqual(
      (await c.read()).events.map((e) => e.args[0]),
      [0, 1],
    );
    assert.deepEqual(
      (await c.read()).events.map((e) => e.args[0]),
      [2, 3],
    );
    assert.equal(c.stats().delivered, 4);
  } finally {
    await c.close();
  }
});
test("ring overflow and malformed native events fail closed", async () => {
  for (const malformed of [false, true]) {
    const f = phidgetFixture(),
      c = createPhidget("VoltageRatioInput", {
        ...f.options,
        maxQueuedEvents: 1,
      });
    await c.ready;
    if (malformed) f.channel().onVoltageRatioChange("bad");
    else {
      f.channel().onVoltageRatioChange(1);
      f.channel().onVoltageRatioChange(2);
    }
    await assert.rejects(c.read(), code(malformed ? "format" : "capacity"));
    await c.close();
  }
});
test("read waits for callbacks and concurrent direct readers reject as busy", async () => {
  const f = phidgetFixture(),
    c = createPhidget("VoltageRatioInput", f.options);
  await c.ready;
  try {
    const waiting = c.read();
    await assert.rejects(c.read(), code("busy"));
    f.channel().onVoltageRatioChange(1);
    assert.equal((await waiting).events.length, 1);
  } finally {
    await c.close();
  }
});
test("network disconnect closes rather than continuing SDK automatic reconnection", async () => {
  const f = phidgetFixture(),
    c = createPhidget("VoltageRatioInput", f.options);
  await c.ready;
  const waiting = c.read();
  await Promise.resolve();
  f.connection().onDisconnect();
  await assert.rejects(waiting, code("closed"));
  await c.close();
  assert.equal(f.connection().deleted, true);
});
test("native errors preserve explicit bounded diagnostics while public failures carry only codes", async () => {
  const f = phidgetFixture(),
    c = createPhidget("VoltageRatioInput", f.options);
  await c.ready;
  f.channel().onError(7, "device diagnostic");
  await assert.rejects(
    c.read(),
    (e) =>
      e.code === "device" &&
      e.sdkCode === 7 &&
      !e.message.includes("diagnostic"),
  );
  assert.deepEqual(c.lastNativeError(), {
    code: 7,
    description: "device diagnostic",
  });
  await c.close();
});
test("a changed tracked native configuration cannot silently change a common reading", async () => {
  const f = phidgetFixture(),
    c = createPhidget("VoltageRatioInput", f.options);
  await c.ready;
  f.channel().dataInterval = 16;
  f.channel().onVoltageRatioChange(1);
  await assert.rejects(c.read(), code("device"));
  await c.close();
});
test("abort rejects an idle native read and clears SDK callbacks/owned transport", async () => {
  const f = phidgetFixture(),
    controller = new AbortController(),
    c = createPhidget("VoltageRatioInput", {
      ...f.options,
      signal: controller.signal,
    });
  await c.ready;
  const waiting = c.read();
  controller.abort();
  await assert.rejects(waiting, code("aborted"));
  await c.close();
  assert.equal(f.channel().onVoltageRatioChange, null);
  assert.equal(f.connection().connected, false);
});
test("pre-abort does not load the SDK;read deadlines close native resources", async () => {
  const f = phidgetFixture(),
    controller = new AbortController();
  controller.abort();
  assert.throws(
    () =>
      createPhidget("VoltageRatioInput", {
        ...f.options,
        signal: controller.signal,
      }),
    code("aborted"),
  );
  assert.equal(f.state.loads, 0);
  const c = createPhidget("VoltageRatioInput", { ...f.options, timeoutMs: 20 });
  await c.ready;
  await assert.rejects(c.read(), code("deadline"));
  await c.close();
});
test("USB transport is explicitly supplied after permission and shares the same SDK channel workflow", async () => {
  const f = phidgetFixture(),
    usb = new f.sdk.NetworkConnection("usb", { name: "usb-granted" });
  usb.connected = true;
  const c = createPhidget("VoltageRatioInput", {
    ...f.options,
    connection: { kind: "usb", create: () => usb },
  });
  await c.ready;
  f.channel().onVoltageRatioChange(0.1);
  assert.equal((await c.read()).events[0].args[0], 0.1);
  await c.close();
  assert.equal(usb.deleted, true);
});
test("late native channel opens are closed after the setup deadline and retain ownership until settlement", async () => {
  const f = phidgetFixture();
  let release;
  f.state.opening = new Promise((resolve) => (release = resolve));
  const c = createPhidget("VoltageRatioInput", {
    ...f.options,
    timeoutMs: 10,
    closeTimeoutMs: 10,
  });
  await assert.rejects(c.ready, code("deadline"));
  assert.equal((await c.close()).forced, true);
  assert.throws(
    () => createPhidget("VoltageRatioInput", f.options),
    code("ownership"),
  );
  release();
  await new Promise((resolve) => setTimeout(resolve, 15));
  assert.equal(f.channel().isOpen, false);
  assert.equal(f.connection().connected, false);
});
