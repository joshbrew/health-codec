import test from "node:test";
import assert from "node:assert/strict";
import { connectEsphomeDevice } from "../src/esphome-session.mjs";
import { createHealthApi } from "health-codec/api";
import { esphomeNativeDevice } from "../src/esphome-device.mjs";
import { startEsphomePeer } from "./esphome-test-peer.mjs";
import {
  selectedFixture,
  domainFixture,
  deviceBindings,
} from "./esphome-selected-fixture.mjs";
async function until(fn, ms = 1000) {
  const start = performance.now();
  while (!fn()) {
    if (performance.now() - start > ms) assert.fail("expected native event");
    await new Promise((r) => setTimeout(r, 5));
  }
}
async function open(
  t,
  bindings,
  fixture = selectedFixture(),
  options = {},
  callbacks = {},
) {
  const p = await startEsphomePeer(fixture);
  t.after(() => p.close());
  const c = await connectEsphomeDevice(
    bindings,
    { ...p.options, ...options },
    callbacks,
  );
  t.after(() => c.close());
  return c;
}
const sensor = (r) =>
  r.event.kind === "message" && r.event.name === "SensorStateResponse";
test("native observer filter runs before asynchronous credits,including during discovery", async (t) => {
  let seen = 0;
  const c = await open(
    t,
    { pulse: deviceBindings.heartRate },
    selectedFixture(),
    { maxPendingCallbacks: 1 },
    {
      onRecordFilter: sensor,
      onRecord() {
        seen++;
        return new Promise(() => {});
      },
    },
  );
  await c.current("pulse");
  assert.equal(seen, 1);
  await c.session.send("PingRequest", {});
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(c.closed, false);
  assert.equal(c.stats().pendingCallbacks, 1);
});
test("common definition forwards native pre-credit selection without consuming unrelated credits", async (t) => {
  const p = await startEsphomePeer(selectedFixture());
  t.after(() => p.close());
  let seen = 0;
  const h = createHealthApi({
    node: esphomeNativeDevice(
      { heartRate: deviceBindings.heartRate },
      {
        ...p.options,
        maxPendingCallbacks: 1,
        onRecordFilter: sensor,
        onRecord() {
          seen++;
          return new Promise(() => {});
        },
      },
    ),
  }).device("node");
  t.after(() => h.disconnect());
  await h.start({});
  assert.equal((await h.getHeartRate()).data.heartRate.state, 0);
  await h.api.connection().session.send("PingRequest", {});
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(seen, 1);
  assert.equal(h.api.connection().closed, false);
});
test("reentrant observer registration starts on the next packet,not the current iteration", async (t) => {
  const c = await open(t, { pulse: deviceBindings.heartRate });
  let original = 0,
    added = 0,
    remove;
  const filter = (r) =>
    r.event.kind === "message" && r.event.name === "PingResponse";
  remove = c.subscribe(
    () => {
      original++;
      remove();
      c.subscribe(() => added++, { filter });
    },
    { filter },
  );
  await c.session.send("PingRequest", {});
  await until(() => original === 1);
  assert.equal(added, 0);
  await c.session.send("PingRequest", {});
  await until(() => added === 1);
  assert.equal(original, 1);
});
test("observer removed by an earlier callback does not receive the current packet", async (t) => {
  const c = await open(t, { pulse: deviceBindings.heartRate });
  let first = 0,
    second = 0,
    removeSecond;
  const filter = (r) =>
    r.event.kind === "message" && r.event.name === "PingResponse";
  c.subscribe(
    () => {
      first++;
      removeSecond();
    },
    { filter },
  );
  removeSecond = c.subscribe(() => second++, { filter });
  await c.session.send("PingRequest", {});
  await until(() => first === 1);
  assert.equal(second, 0);
});
test("explicit camera stream renews its native lease and stops renewing on close", async (t) => {
  const f = domainFixture("camera");
  f.camera = f.states;
  f.states = [];
  const c = await open(t, { image: { domain: "camera", key: 0 } }, f, {
    camera: { stream: true },
    readTimeoutMs: null,
  });
  await c.current("image");
  const first = c.entity("image").raw;
  await until(() => c.stats().cameraRenewals >= 1, 3500);
  await until(() => c.entity("image").raw !== first);
  assert.equal(c.stats().cameraRenewalScheduled, true);
  assert.equal(c.entity("image").kind, "camera-chunk");
  assert.equal((await c.close()).forced, false);
  assert.equal(c.stats().cameraRenewalScheduled, false);
  assert.equal(c.stats().readerDone, true);
});
test("single camera request leaves no renewal loop", async (t) => {
  const f = domainFixture("camera");
  f.camera = f.states;
  f.states = [];
  const c = await open(t, { image: { domain: "camera", key: 0 } }, f, {
    camera: { single: true },
  });
  await c.current("image");
  assert.equal(c.stats().cameraRenewals, 0);
  assert.equal(c.stats().cameraRenewalScheduled, false);
});
