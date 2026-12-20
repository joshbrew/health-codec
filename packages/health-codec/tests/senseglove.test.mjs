import test from "node:test";
import assert from "node:assert/strict";
import {
  connectSenseGlove,
  createSenseGloveHost,
  senseGloveDevice,
  readSenseGloveFrame,
  readSenseGloveOutput,
} from "../dist/local/senseglove.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  fixture,
  frame,
  profile,
  receipt,
  waveform,
} from "./fixtures/senseglove.mjs";
const tick = () => new Promise((r) => setImmediate(r)),
  selection = (model) => ({ deviceId: model + "-right", hand: "right" }),
  output = { holdMs: 200, forceLevels: [0, 0.2, 0.4, 0.6, 0.8] };
test("late setup after deadline closes the exact returned native scope before reuse", async () => {
  const { rpc, state } = fixture(),
    host = createSenseGloveHost(rpc),
    request = rpc.request.bind(rpc);
  let finish;
  rpc.request = (m, input) =>
    m === "open"
      ? new Promise((r) => (finish = () => request(m, input).then(r)))
      : request(m, input);
  await assert.rejects(
    connectSenseGlove(
      { host, model: "nova2", requestTimeoutMs: 5 },
      selection("nova2"),
    ),
    (e) => e.code === "deadline",
  );
  await assert.rejects(
    connectSenseGlove({ host, model: "nova2" }, selection("nova2")),
    (e) => e.code === "busy",
  );
  finish();
  await tick();
  await tick();
  assert.equal(state.opened.size, 0);
  rpc.request = request;
  const c = await connectSenseGlove(
    { host, model: "nova2" },
    selection("nova2"),
  );
  await c.close();
});
test("native output false is preserved without replay", async () => {
  const { c, rpc, state } = await setup();
  const request = rpc.request.bind(rpc);
  rpc.request = (m, input) => {
    if (m === "output") {
      state.calls.push({ method: m, input });
      const r = receipt(input.output);
      r.accepted = false;
      r.forceQueued = false;
      r.sendResult = null;
      return Promise.resolve(r);
    }
    return request(m, input);
  };
  const r = await c.output(output);
  assert.equal(r.accepted, false);
  assert.equal(r.forceQueued, false);
  assert.equal(state.calls.filter((c) => c.method === "output").length, 1);
  await c.close();
});
test("contradictory native acceptance triggers owned cleanup", async () => {
  const { c, rpc } = await setup();
  const request = rpc.request.bind(rpc);
  rpc.request = (m, input) => {
    if (m === "output") {
      const r = receipt(input.output);
      r.forceQueued = false;
      return Promise.resolve(r);
    }
    return request(m, input);
  };
  await assert.rejects(c.output(output), (e) => e.code === "protocol");
  await c.close();
  assert.equal(c.closed, true);
});
test("lifetime transport loss initiates exact owned cleanup", async () => {
  const { rpc, state } = fixture(),
    abort = new AbortController();
  rpc.signal = abort.signal;
  const c = await connectSenseGlove(
    { host: createSenseGloveHost(rpc), model: "nova2" },
    selection("nova2"),
  );
  abort.abort();
  await c.close();
  assert.equal(state.opened.size, 0);
  assert.equal(c.closed, true);
});
test("native reply size budget and protocol model reject before unsafe data escapes", async () => {
  const f = frame();
  f.model = "unknown";
  assert.throws(
    () => readSenseGloveFrame(f),
    (e) => e.code === "protocol",
  );
  const big = frame();
  big.extension = Array(5).fill("x".repeat(1000000));
  assert.throws(
    () => readSenseGloveFrame(big),
    (e) => e.code === "protocol",
  );
});
async function setup(model = "nova2", extra = {}) {
  const { rpc, state } = fixture(),
    host = createSenseGloveHost(rpc),
    options = { host, model, ...extra },
    c = await connectSenseGlove(options, selection(model));
  return { rpc, state, host, options, c };
}
for (const model of ["dk1", "nova", "nova2"])
  test(
    model +
      " preserves exact sensor layout, flags, floats, raw bytes, serialization and extensions",
    async () => {
      const { c } = await setup(model);
      const f = await c.read();
      assert.equal(f.model, model);
      assert.equal(f.sensors.value.model, model);
      assert.ok(Number.isNaN(f.sensors.value.imuRotation.x));
      assert.deepEqual([...f.rawSensor.value], [0, 128, 255]);
      assert.equal(f.imu.value, null);
      assert.equal(f.pose.value.normalizedFlexion[0], -1);
      assert.equal(f.extension.future[1], 2);
      assert.equal(f.lastStop, null);
      assert.equal((await c.close()).forced, false);
    },
  );
test("canonical dispatcher, typed native extensions, exact instance/model/hand and clean repeatable close", async () => {
  const { rpc, host, c } = await setup();
  assert.equal(createSenseGloveHost(rpc), host);
  assert.equal(c.api.host.rpc, rpc);
  assert.equal((await c.api.host.rpc.customDiagnostic()).code, 7);
  assert.equal(c.api.opened.profile.ipcAddress, null);
  await c.output({ ...output, squeezeLevel: 0 });
  assert.equal((await c.stop()).outcome, "sdk-stop-dispatched");
  const receipt = await c.close();
  assert.equal(receipt.forced, false);
  assert.equal(await c.close(), receipt);
});
test("same source device cannot be opened twice; distinct gloves share one dispatcher", async () => {
  const { rpc, state } = fixture(),
    host = createSenseGloveHost(rpc);
  const a = await connectSenseGlove(
    { host, model: "nova2" },
    selection("nova2"),
  );
  await assert.rejects(
    connectSenseGlove({ host, model: "nova2" }, selection("nova2")),
    (e) => e.code === "busy",
  );
  const b = await connectSenseGlove({ host, model: "nova" }, selection("nova"));
  assert.equal(state.opened.size, 2);
  await a.close();
  await b.close();
});
for (const [label, value] of Object.entries({
  empty: { holdMs: 100 },
  duration: { ...output, holdMs: 0 },
  levels: { ...output, forceLevels: [1, 2, 3, 4, 5] },
  count: { ...output, forceLevels: [0] },
  nan: { ...output, forceLevels: [NaN, 0, 0, 0, 0] },
  unknown: { ...output, amplitude: 1 },
  infinite: {
    holdMs: 100,
    waveforms: [{ location: 1, waveform: { ...waveform, repeatAmount: 0 } }],
  },
  waveDuration: { holdMs: 20, waveforms: [{ location: 1, waveform }] },
  waveFrequency: {
    holdMs: 200,
    waveforms: [
      { location: 1, waveform: { ...waveform, frequencyStart: 600 } },
    ],
  },
  waveJump: {
    holdMs: 200,
    waveforms: [
      {
        location: 1,
        waveform: {
          ...waveform,
          frequencyStart: 300,
          frequencySwitchFactor: 2,
        },
      },
    ],
  },
  duplicate: {
    holdMs: 200,
    waveforms: [
      { location: 1, waveform },
      { location: 1, waveform },
    ],
  },
}))
  test("reject " + label + " before native output", async () => {
    const { c, state } = await setup();
    await assert.rejects(c.output(value), (e) => e.code === "input");
    assert.equal(state.calls.filter((c) => c.method === "output").length, 0);
    await c.close();
  });
test("native waveform support and model-specific squeeze/mode are not invented", async () => {
  const { c, state } = await setup("dk1");
  await assert.rejects(
    c.output({ ...output, squeezeLevel: 0.5 }),
    (e) => e.code === "unsupported",
  );
  await assert.rejects(
    c.output({ holdMs: 200, waveforms: [{ location: 1, waveform }] }),
    (e) => e.code === "unsupported",
  );
  await assert.rejects(c.sensorMode("raw"), (e) => e.code === "unsupported");
  assert.equal(state.calls.filter((c) => c.method === "output").length, 0);
  await c.close();
});
test("request snapshots survive caller mutation and return effective native waveform fields", async () => {
  const { c, rpc } = await setup();
  const a = [0, 0.1, 0.2, 0.3, 0.4],
    w = { ...waveform };
  let seen;
  const request = rpc.request.bind(rpc);
  rpc.request = async (m, input) => {
    if (m === "output") {
      seen = input;
      const r = receipt(input.output);
      r.waveforms[0].effective.frequencyStart = 180;
      return r;
    }
    return request(m, input);
  };
  const pending = c.output({
    holdMs: 200,
    forceLevels: a,
    waveforms: [{ location: 1, waveform: w }],
  });
  a[0] = 1;
  w.frequencyStart = 500;
  const r = await pending;
  assert.equal(seen.output.forceLevels[0], 0);
  assert.equal(seen.output.waveforms[0].waveform.frequencyStart, 170);
  assert.equal(r.waveforms[0].effective.frequencyStart, 180);
  await c.close();
});
test("invalid native identity is closed by known returned token", async () => {
  const { rpc, state } = fixture();
  state.profiles.find((p) => p.model === "nova2").isRight = false;
  await assert.rejects(
    connectSenseGlove(
      { host: createSenseGloveHost(rpc), model: "nova2" },
      selection("nova2"),
    ),
    (e) => e.code === "protocol",
  );
  assert.equal(state.calls.filter((c) => c.method === "close").length, 1);
});
test("weaker native hold/idle limits and absent watchdog are rejected", async () => {
  for (const field of ["maxHoldMs", "idleTimeoutMs", "nativeWatchdog"]) {
    const { rpc } = fixture(),
      request = rpc.request.bind(rpc);
    rpc.request = async (m, input) => {
      const v = await request(m, input);
      if (m === "open") v[field] = field === "nativeWatchdog" ? false : 60000;
      return v;
    };
    await assert.rejects(
      connectSenseGlove(
        { host: createSenseGloveHost(rpc), model: "nova2" },
        selection("nova2"),
      ),
      (e) => e.code === "protocol",
    );
  }
});
test("per-call abort closes native scope while a late read is still pending", async () => {
  const { c, rpc, options } = await setup();
  const request = rpc.request.bind(rpc);
  let finish;
  rpc.request = (m, input) =>
    m === "read" ? new Promise((r) => (finish = r)) : request(m, input);
  const abort = new AbortController(),
    p = c.read(abort.signal);
  abort.abort();
  await assert.rejects(p, (e) => e.code === "aborted");
  const result = await c.close();
  assert.equal(result.forced, true);
  await assert.rejects(
    connectSenseGlove(options, selection("nova2")),
    (e) => e.code === "busy",
  );
  finish(frame("nova2", "nova2-right"));
  await tick();
  await tick();
  const again = await connectSenseGlove(options, selection("nova2"));
  await again.close();
});
test("failed native close quarantines a device while retaining software stop results", async () => {
  const { c, options, state } = await setup();
  state.closeWorks = false;
  await c.output(output);
  assert.equal((await c.close()).forced, true);
  assert.equal(c.api.lastNativeCloseResult.possibleOutput, true);
  assert.equal(c.api.lastNativeCloseResult.stop.sendResult, false);
  await assert.rejects(
    connectSenseGlove(options, selection("nova2")),
    (e) => e.code === "busy",
  );
});
test("strict frame schema, own-data arrays and bounded binary are enforced without calling getters", async () => {
  for (const change of [
    (f) => (f.rawSensor.value = []),
    (f) => (f.sensors.value.model = "dk1"),
    (f) => (f.pose.value.jointRotations = [[{}]]),
    (f) => (f.rawSensor.value = new Uint8Array(1048577)),
  ]) {
    const f = frame();
    change(f);
    assert.throws(() => readSenseGloveFrame(f));
  }
  let invoked = 0;
  const a = [0, 0, 0, 0, 0];
  Object.defineProperty(a, "0", {
    get() {
      invoked++;
      return 0;
    },
    enumerable: true,
  });
  assert.throws(() =>
    readSenseGloveOutput({ ...output, forceLevels: a }, "nova2", 1000),
  );
  assert.equal(invoked, 0);
});
test("explicit calibration/mode commands preserve native false; no automatic poll or retry", async () => {
  const { c, rpc, state } = await setup();
  const request = rpc.request.bind(rpc);
  rpc.request = (m, input) =>
    m === "sensorMode" ? Promise.resolve({ sent: false }) : request(m, input);
  await c.calibration("reset");
  assert.equal((await c.sensorMode("raw")).sent, false);
  await tick();
  assert.equal(state.calls.filter((c) => c.method === "read").length, 0);
  await c.close();
});
test("common start/profile/devices/activity/output/disconnect retains raw native and software cleanup", async () => {
  const { rpc } = fixture(),
    host = createSenseGloveHost(rpc),
    definition = senseGloveDevice({ host, model: "nova2" }),
    api = createHealthApi({ glove: definition }),
    glove = api.device("glove");
  await glove.start(selection("nova2"));
  const data = await glove.getActivity();
  assert.equal(data.data.activity.model, "nova2");
  assert.ok(Number.isNaN(data.raw.sensors.value.imuRotation.x));
  assert.equal((await glove.getDevices()).data.devices.length, 3);
  assert.equal((await glove.command("output", output)).data.accepted, true);
  await api.close();
  assert.equal(definition.api.lastCloseResult.forced, false);
});
test("bounded concurrency allows feedback beside a pending read without admitting unlimited work", async () => {
  const { c, rpc } = await setup("nova2", { maxPendingRequests: 2 });
  const request = rpc.request.bind(rpc);
  let finish;
  rpc.request = (m, input) =>
    m === "read" ? new Promise((r) => (finish = r)) : request(m, input);
  const read = c.read(),
    send = c.output(output);
  await assert.rejects(c.read(), (e) => e.code === "busy");
  assert.equal((await send).accepted, true);
  finish(frame("nova2", "nova2-right"));
  await read;
  await c.close();
});
test("common activity stream obeys consumer demand and creates no prefetch at yield", async () => {
  const { rpc, state } = fixture(),
    definition = senseGloveDevice({
      host: createSenseGloveHost(rpc),
      model: "nova2",
    }),
    api = createHealthApi({ glove: definition }),
    glove = api.device("glove");
  await glove.start(selection("nova2"));
  const stream = glove.stream("activity", { intervalMs: 1 });
  const first = await stream.next();
  assert.equal(first.value.data.activity.model, "nova2");
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(state.calls.filter((c) => c.method === "read").length, 1);
  await stream.return();
  await api.close();
});
test("stream abort clears a long cadence wait immediately", async () => {
  const { c, host } = await setup(),
    definition = senseGloveDevice({ host, model: "nova2" }),
    abort = new AbortController();
  const stream = definition.streams.activity(
    { intervalMs: 60000 },
    { session: c, signal: abort.signal },
  );
  await stream.next();
  const pending = stream.next();
  abort.abort();
  await assert.rejects(pending, (e) => e.code === "aborted");
  await c.close();
});
