import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import {
  connectPlux,
  pluxDevice,
  pluxAcquisition,
  PluxError,
} from "../src/plux.mjs";
import { createHealthApi } from "health-codec/api";
import { pythonPath } from "./plux-test-runtime.mjs";
const modulePath = fileURLToPath(
  new URL("./fixtures/plux.py", import.meta.url),
);
const options = (mode = "a0", extra = {}) => ({
  pythonPath,
  modulePath,
  path: "BTH00:11:22:79:00:" + mode,
  deviceClass: "MemoryDev",
  timeoutMs: 2000,
  closeTimeoutMs: 1000,
  ...extra,
});
const time = {
  year: 2026,
  month: 11,
  day: 3,
  hour: 4,
  minute: 5,
  second: 6,
  microsecond: 456789,
  fold: 0,
  utcOffsetSeconds: null,
};
const schedule = (extra = {}) => ({
  startTime: 1,
  baseFreq: 0.125,
  sources: [
    { port: 3, freqDivisor: 2 },
    { port: 9, chMask: 3 },
  ],
  text: "fixture ✓",
  ...extra,
});
const code = (value) => (e) => e instanceof PluxError && e.code === value;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function open(t, mode = "a0", extra = {}) {
  const c = await connectPlux(options(mode, extra));
  t.after(() => c.close());
  return c;
}

test("connect and close do not implicitly invoke hardware or storage mutations", async (t) => {
  const c = await open(t);
  assert.deepEqual((await c.getProperties()).controlCalls, []);
  assert.equal((await c.close()).internalRecordingStopped, false);
});
test("explicit digital controls preserve bool and native null result and serialize with live callbacks", async (t) => {
  const c = await open(t);
  const r = await c.setDOut(true);
  assert.equal(r.operation, "setDOut");
  assert.equal(r.sdkReturned, true);
  assert.equal(r.request.state, true);
  assert.equal(r.nativeResult, null);
  await c.start({ baseFreq: 250.5, sources: [{ port: 3 }] });
  await wait(15);
  await c.setDOut(false);
  assert.ok((await c.read()).frameCount > 0);
  assert.equal(c.diagnostics().active, true);
  assert.deepEqual(
    (await c.getProperties()).controlCalls.map((c) => c.value),
    [true, false],
  );
  for (const invalid of [1, 0, "true", undefined, null])
    await assert.rejects(c.setDOut(invalid), code("input"));
});
test("setTime is an explicit native wall calendar with exact requested microseconds", async (t) => {
  const c = await open(t),
    r = await c.setTime(time);
  assert.deepEqual({ ...r.request }, time);
  assert.deepEqual({ ...(await c.getTime()) }, time);
  for (const invalid of [
    undefined,
    new Date(),
    { ...time, utcOffsetSeconds: 3600 },
    { ...time, fold: 1 },
    { ...time, year: 2025, month: 2, day: 29 },
    { ...time, path: "other" },
  ])
    await assert.rejects(c.setTime(invalid), code("input"));
  assert.equal((await c.getProperties()).controlCalls.length, 1);
});
test("SDK1.10 schedule fields preserve trigger1,fractional rate,source layout and canonical defaults", async (t) => {
  const c = await open(t),
    r = await c.addSchedule(schedule());
  assert.equal(r.operation, "addSchedule");
  assert.equal(r.request.nativeType, "Schedule");
  assert.equal(r.request.startTime, 1);
  assert.equal(r.request.nSessions, 1);
  assert.equal(r.request.repeatPeriod, 0);
  assert.equal(r.request.duration, 0);
  assert.equal(r.request.baseFreq, 0.125);
  assert.deepEqual(
    r.request.sources.map((s) => [s.port, s.freqDivisor, s.chMask, s.nBits]),
    [
      [3, 2, 1, 16],
      [9, 1, 3, 16],
    ],
  );
  assert.equal((await c.getSchedules())[0].text, "fixture ✓");
  await c.deleteSchedule(1);
  assert.equal((await c.getSchedules()).length, 0);
});
test("calendar schedule deletion reuses the fresh native calendar identity", async (t) => {
  const c = await open(t);
  await c.addSchedule(schedule({ startTime: time, duration: 20 }));
  const selected = (await c.getSchedules())[0];
  assert.deepEqual({ ...selected.startTime }, time);
  const deleted = await c.deleteSchedule(selected.startTime);
  assert.deepEqual({ ...deleted.request }, time);
  assert.equal((await c.getSchedules()).length, 0);
});
test("memory controls reject live acquisition and unread callbacks without auto-stopping or discarding", async (t) => {
  const c = await open(t);
  await c.start({ baseFreq: 1000, sources: [{ port: 3 }] });
  await wait(20);
  for (const operation of [
    () => c.setTime(time),
    () => c.addSchedule(schedule()),
    () => c.deleteAllSessions(),
    () => c.reset(),
  ])
    await assert.rejects(operation(), code("busy"));
  assert.equal(await c.getNumChannels(), 1);
  await c.stop();
  await assert.rejects(c.setTime(time), code("busy"));
  await c.read({ maxFrames: 4096 });
  await c.setTime(time);
  assert.deepEqual(
    (await c.getProperties()).controlCalls.map((c) => c.method),
    ["setTime"],
  );
});
test("running internal schedules block idle mutations;explicit stopSessionAcq leaves live acquisition intact", async (t) => {
  const c = await open(t, "a1");
  for (const operation of [
    () => c.setTime(time),
    () => c.addSchedule(schedule()),
    () => c.deleteAllSchedules(),
    () => c.deleteAllSessions(),
    () => c.reset(),
  ])
    await assert.rejects(operation(), code("busy"));
  assert.deepEqual((await c.getProperties()).controlCalls, []);
  await c.start({ baseFreq: 500, sources: [{ port: 3 }] });
  const r = await c.stopSessionAcq();
  assert.equal(r.operation, "stopSessionAcq");
  assert.equal(r.sdkReturned, true);
  assert.equal(await c.getNumChannels(), 1);
  assert.equal((await c.getSchedules())[0].running, false);
});
test("missing and ambiguous deleteSchedule selectors reject without a native deletion", async (t) => {
  for (const mode of ["a0", "a6"]) {
    const c = await open(t, mode),
      key = mode === "a6" ? (await c.getSchedules())[0].startTime : 1;
    await assert.rejects(c.deleteSchedule(key), code("ownership"));
    assert.deepEqual((await c.getProperties()).controlCalls, []);
    await c.deleteAllSchedules();
    assert.deepEqual(await c.getSchedules(), []);
    await c.close();
  }
});
test("bulk storage deletion is explicit and retains native return-only evidence", async (t) => {
  const c = await open(t);
  assert.ok((await c.getSessions()).length > 0);
  const r = await c.deleteAllSessions();
  assert.equal(r.operation, "deleteAllSessions");
  assert.equal(r.request, null);
  assert.equal(r.nativeResult, null);
  assert.deepEqual(await c.getSessions(), []);
  assert.equal(c.closed, false);
});
test("reset is terminal and does not reuse cached device state after SDK return", async (t) => {
  const c = await open(t),
    r = await c.reset();
  assert.equal(r.sdkReturned, true);
  assert.equal(r.operation, "reset");
  assert.equal(r.close.forced, false);
  assert.equal(c.closed, true);
  await assert.rejects(c.getProperties(), code("closed"));
  const fresh = await connectPlux(options());
  await fresh.close();
});
test("a returned reset and an unresponsive close are reported separately", async (t) => {
  const c = await open(t, "a4", { closeTimeoutMs: 100 }),
    r = await c.reset();
  assert.equal(r.sdkReturned, true);
  assert.equal(r.close.forced, true);
  assert.equal(r.close.closeReturned, false);
  await assert.rejects(connectPlux(options("a4")), code("ownership"));
});
test("abort during a blocked control fences the process and quarantines uncertain ownership", async (t) => {
  const a = new AbortController(),
    c = await open(t, "a2", { signal: a.signal, closeTimeoutMs: 100 }),
    p = c.setDOut(true);
  setTimeout(() => a.abort(), 20);
  await assert.rejects(p, code("aborted"));
  assert.equal((await c.close()).forced, true);
  await assert.rejects(connectPlux(options("a2")), code("ownership"));
});
test("a control deadline also fences a blocked SDK call", async (t) => {
  const c = await open(t, "a2", {
    path: "BTH00:11:22:79:01:a2",
    timeoutMs: 600,
    closeTimeoutMs: 100,
  });
  await assert.rejects(c.setDOut(true), code("deadline"));
  assert.equal(c.closed, true);
});
test("failure after a possible native write is not retried or disclosed as raw exception text", async (t) => {
  const c = await open(t, "a3");
  await assert.rejects(
    c.addSchedule(schedule()),
    (e) => code("backend")(e) && !e.message.includes("sensitive"),
  );
  assert.equal(c.closed, true);
  await c.close();
  await assert.rejects(connectPlux(options("a3")), code("ownership"));
});
test("prepared replay blocks every hardware mutation and leaves its connection available for explicit stop", async (t) => {
  const c = await open(t),
    session = (await c.getSessions())[0];
  await c.startReplay(session);
  for (const operation of [
    () => c.setDOut(true),
    () => c.setTime(time),
    () => c.addSchedule(schedule()),
    () => c.deleteSchedule(1),
    () => c.deleteAllSchedules(),
    () => c.deleteAllSessions(),
    () => c.stopSessionAcq(),
    () => c.reset(),
  ])
    await assert.rejects(operation(), code("busy"));
  assert.equal(c.closed, false);
  await c.stop();
  assert.deepEqual((await c.getProperties()).controlCalls, []);
});
test("common commands stop/drain/configure/restart the host-pinned source with the same typed lifecycle", async () => {
  const d = createHealthApi({
    p: pluxDevice(
      { ecg: [{ port: 3, channel: 0 }] },
      {
        ...options(),
        source: {
          targetUserId: "u",
          connectionId: "control",
          deviceId: "plux",
          transport: "native",
        },
        acquisition: { baseFreq: 250.5, sources: [{ port: 3 }] },
      },
    ),
  }).device("p");
  await d.start({});
  try {
    const a = new AbortController();
    assert.equal(
      (await d.command("setDOut", { state: true, signal: a.signal })).data
        .sdkReturned,
      true,
    );
    await d.command("stop");
    const raw = await d.command("read", { maxFrames: 4096 });
    assert.ok(raw.data.samples instanceof Uint16Array);
    assert.equal(raw.data.bufferedFrames, 0);
    assert.equal(
      (await d.command("setTime", { ...time, signal: a.signal })).data
        .operation,
      "setTime",
    );
    assert.equal(
      (await d.command("addSchedule", schedule())).data.request.nSessions,
      1,
    );
    assert.equal(
      (await d.command("deleteSchedule", { startTime: 1 })).status,
      "ok",
    );
    assert.equal((await d.command("deleteAllSessions")).data.sdkReturned, true);
    assert.equal((await d.command("start")).status, "ok");
    const r = await d.getEcg();
    assert.equal(r.data.ecg.baseFreq, 250.5);
  } finally {
    await d.disconnect();
  }
});
test("invalid schedule inputs fail without truncation,unsupported repetitions or alias fields", async (t) => {
  const c = await open(t);
  for (const extra of [
    { duration: -1 },
    { duration: 1.5 },
    { duration: 4294967296 },
    { text: "x".repeat(71) },
    { text: "x\0y" },
    { text: "\ud800" },
    { nSessions: 2 },
    { nRepeats: 0 },
    { repeatPeriod: 1 },
    { startTime: 0 },
    { baseFreq: 0 },
    { baseFreq: NaN },
    { sources: [{ port: 1, chMask: 3 }] },
  ])
    await assert.rejects(c.addSchedule(schedule(extra)), code("input"));
  assert.deepEqual((await c.getProperties()).controlCalls, []);
  assert.equal(
    pluxAcquisition({ baseFreq: 0.125, sources: [{ port: 3, freqDivisor: 2 }] })
      .columns[0].sampleRateHz,
    0.0625,
  );
});
test("SignalsDev keeps memory-only controls unavailable without trying their SDK methods", async (t) => {
  const c = await open(t, "a0", { deviceClass: "SignalsDev" });
  for (const operation of [
    () => c.setTime(time),
    () => c.addSchedule(schedule()),
    () => c.deleteSchedule(1),
    () => c.deleteAllSchedules(),
    () => c.deleteAllSessions(),
    () => c.stopSessionAcq(),
  ])
    await assert.rejects(operation(), code("unsupported"));
  await c.setDOut(false);
  assert.equal(c.closed, false);
  assert.equal(typeof c.getParameter, "undefined");
  assert.equal(typeof c.setParameter, "undefined");
});

test("a common command signal cancels a blocked control and fences its native process", async () => {
  const d = createHealthApi({
    p: pluxDevice(
      { ecg: [{ port: 3, channel: 0 }] },
      {
        ...options("a2", { path: "BTH00:11:22:79:03:a2", closeTimeoutMs: 100 }),
        source: {
          targetUserId: "u",
          connectionId: "aborted-control",
          deviceId: "plux",
          transport: "native",
        },
        acquisition: { baseFreq: 1000, sources: [{ port: 3 }] },
      },
    ),
  }).device("p");
  await d.start({});
  const a = new AbortController(),
    pending = d.command("setDOut", { state: true, signal: a.signal });
  setTimeout(() => a.abort(), 30);
  const result = await pending;
  assert.equal(result.status, "aborted");
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.forced, true);
});

test("common command schema errors cannot turn ignored fields into a native mutation", async () => {
  const d = createHealthApi({
    p: pluxDevice(
      { ecg: [{ port: 3, channel: 0 }] },
      {
        ...options(),
        source: {
          targetUserId: "u",
          connectionId: "invalid-control",
          deviceId: "plux",
          transport: "native",
        },
        acquisition: { baseFreq: 1000, sources: [{ port: 3 }] },
      },
    ),
  }).device("p");
  await d.start({});
  try {
    for (const [name, request] of [
      ["setDOut", { state: true, path: "other" }],
      ["deleteAllSessions", { path: "other" }],
      ["read", { url: "other" }],
      ["start", { acquisition: { sources: [] } }],
      ["setTime", { ...time, timezone: "UTC" }],
      ["setDOut", { state: true, signal: "invalid" }],
    ]) {
      const result = await d.command(name, request);
      assert.equal(result.status, "source-error");
      assert.equal(result.code, "input");
    }
    assert.deepEqual(
      (await d.command("describe")).data.properties.controlCalls,
      [],
    );
  } finally {
    await d.disconnect();
  }
});

test("common reset ends the coordinator session and a subsequent start creates a fresh native owner", async () => {
  const d = createHealthApi({
    p: pluxDevice(
      { ecg: [{ port: 3, channel: 0 }] },
      {
        ...options(),
        source: {
          targetUserId: "u",
          connectionId: "common-reset",
          deviceId: "plux",
          transport: "native",
        },
        acquisition: { baseFreq: 1000, sources: [{ port: 3 }] },
      },
    ),
  }).device("p");
  await d.start({});
  try {
    await d.command("stop");
    await d.command("read", { maxFrames: 4096 });
    const result = await d.command("reset");
    assert.equal(result.status, "ok");
    assert.equal(result.data.sdkReturned, true);
    assert.equal(d.state(), "setup-required");
    assert.equal((await d.getEcg()).status, "setup-required");
    await d.start({});
    assert.equal(
      (await d.command("describe")).data.properties.controlCalls.length,
      0,
    );
  } finally {
    await d.disconnect();
  }
});
