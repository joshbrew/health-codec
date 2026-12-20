import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "health-codec/api";
import { PhidgetError } from "health-codec/local/phidgets";
import { createDevices } from "../examples/loadsol-embd-devices.mjs";
import {
  phidgetFixture,
  source,
} from "../../health-codec/tests/fixtures/phidgets.mjs";
import { startHealthDemoWorker } from "health-codec-node/server";
import {
  connectHealthServer,
  healthHttpTransport,
} from "health-codec/api/remote";
const context = {
  source: (id) => ({
    ...source,
    targetUserId: "authorized-owner",
    deviceId: id,
  }),
};
const config = (f) => ({
  ...f.options,
  dataIntervalMs: 8,
  calibration: { zero: 0, scale: 2000 },
});
function device(f, host = config(f)) {
  return createHealthApi({
    embd: createDevices(context, host).embd.device,
  }).device("embd");
}
test("analog recipe is inert,requires explicit calibration,and pins native volts/trigger/interval readback", async () => {
  const f = phidgetFixture("VoltageInput"),
    host = config(f),
    d = device(f, host);
  assert.equal(f.state.loads, 0);
  host.calibration.scale = 1;
  await d.start({
    address: { deviceSerialNumber: 1 },
    source: { targetUserId: "other" },
  });
  try {
    const p = await d.getProfile();
    assert.equal(p.data.profile.kind, "VoltageInput");
    assert.equal(p.data.profile.readback.sensorType, 0);
    assert.equal(p.data.profile.readback.changeTrigger, 0);
    assert.equal(p.data.profile.readback.dataIntervalMs, 8);
    assert.equal(p.data.profile.address.deviceSerialNumber, 123456);
    assert.equal(d.api.connection().nativeChannel(), f.channel());
    assert.equal(d.api.connection().nativeSdk(), f.sdk);
    f.channel().onVoltageChange(1.25);
    const r = await d.getForce();
    assert.equal(r.data.force.values[0], 2500);
    assert.equal(r.raw.source.targetUserId, "authorized-owner");
  } finally {
    await d.disconnect();
  }
  assert.equal(d.api.lastCloseResult.channelClosed, true);
  assert.equal(d.api.lastCloseResult.transportClosed, true);
  for (const calibration of [
    undefined,
    { zero: 0, scale: NaN },
    { zero: 0, scale: 0 },
    { zero: 0, scale: -1 },
  ])
    assert.throws(() => device(f, { ...config(f), calibration }), PhidgetError);
});
test("host calibration preserves raw volts,nonfinites,range excursions and clocks without quantizing or clamping", async () => {
  const f = phidgetFixture("VoltageInput"),
    d = device(f);
  await d.start({});
  try {
    const input = [-0, 0.00125, 1.25, 2.5, -0.1, 2.6, NaN, Infinity];
    for (const v of input) f.channel().onVoltageChange(v);
    const r = await d.getForce(),
      s = r.data.force;
    assert.equal(s.unit, "N");
    assert.equal(s.from, "voltage");
    assert.deepEqual([...s.nativeValues], input);
    assert.deepEqual(
      [...s.values],
      input.map((v) => (v - 0) * 2000),
    );
    assert.deepEqual([...s.finite], [1, 1, 1, 1, 1, 1, 0, 0]);
    assert.equal(s.clock.kind, "unspecified");
    assert.deepEqual(
      r.raw.events.map((e) => e.args[0]),
      input,
    );
    assert.equal(s.receivedTimeMs[0], r.raw.events[0].receivedTimeMs);
    assert.ok(Object.is(s.values[0], -0));
    assert.equal(s.values[4], -200);
    assert.equal(s.values[5], 5200);
  } finally {
    await d.disconnect();
  }
});
test("bounded native ring overflow fails visibly and closes owned channel/transport", async () => {
  const f = phidgetFixture("VoltageInput"),
    d = device(f, { ...config(f), maxQueuedEvents: 2 });
  await d.start({});
  for (const v of [0, 1, 2]) f.channel().onVoltageChange(v);
  assert.equal((await d.getForce()).status, "source-error");
  await d.disconnect();
  assert.equal(f.channel().isOpen, false);
  assert.equal(f.connection().connected, false);
  assert.equal(d.api.lastCloseResult.channelClosed, true);
  assert.equal(d.api.lastCloseResult.transportClosed, true);
  const calls = f.channel().closeCalls;
  await d.disconnect();
  assert.equal(f.channel().closeCalls, calls);
});
test("cancelled pending force read releases owned input and waits for acknowledged cleanup", async () => {
  const f = phidgetFixture("VoltageInput"),
    d = device(f);
  await d.start({});
  const a = new AbortController(),
    reading = d.getForce({ signal: a.signal });
  a.abort();
  const r = await reading;
  assert.ok(["aborted", "closed", "source-error"].includes(r.status));
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.forced, false);
  assert.equal(f.channel().isOpen, false);
  assert.equal(f.connection().connected, false);
  assert.equal(d.api.lastCloseResult.channelClosed, true);
  assert.equal(d.api.lastCloseResult.transportClosed, true);
});
test("embd recipe passes authenticated acquisition-worker HTTP with native volts and host choices intact", async () => {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./novel-embd-server-fixture.mjs", import.meta.url),
    ownerId: "authorized-owner",
    deviceIds: ["embd"],
    sockets: false,
    allowedOrigins: [],
  });
  let client, d;
  try {
    const transport = healthHttpTransport(host.url, { token: host.token });
    client = await connectHealthServer(transport);
    d = await client.start("embd", {
      address: { deviceSerialNumber: 1 },
      calibration: { zero: 0, scale: 1 },
      source: { targetUserId: "other" },
    });
    const p = await d.getProfile(),
      r = await d.getForce();
    assert.equal(p.data.profile.address.deviceSerialNumber, 123456);
    assert.equal(r.data.force.values[0], 2500);
    assert.equal(r.data.force.nativeValues[0], 1.25);
    assert.equal(r.raw.events[0].args[0], 1.25);
    assert.equal(r.raw.source.targetUserId, "authorized-owner");
    await assert.rejects(
      transport.request({
        operation: "command",
        deviceId: "embd",
        command: "zero",
        request: {},
      }),
      (e) => e.code === "forbidden",
    );
    await d.disconnect();
    d = undefined;
  } finally {
    await d?.disconnect();
    await client?.close();
    assert.equal((await host.close()).forced, false);
  }
});
