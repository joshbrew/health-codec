import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHealthApi } from "health-codec/api";
import { createEyeLink, eyeLinkDevice } from "health-codec-node/eyelink";
import { pythonPath } from "./plux-test-runtime.mjs";
const source = {
  transport: "native",
  targetUserId: "owner",
  deviceId: "explicit-tracker",
  connectionId: "eye-session",
};
const options = (mode = 1, more = {}) => ({
  source,
  address: "10.99.0." + mode,
  recording: "owned-link",
  pythonExecutable: pythonPath,
  bridgePath: fileURLToPath(new URL("./eyelink_fixture.py", import.meta.url)),
  timeoutMs: 3000,
  closeTimeoutMs: 1500,
  ...more,
});
const code = (c) => (e) => e.code === c;
const log = async (mode) =>
  (
    await readFile(
      join(tmpdir(), `health-codec-eyelink-10.99.0.${mode}.log`),
      "utf8",
    )
  ).replaceAll("\r\n", "\n");
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

test("isolated production helper preserves all selected link kinds,wide clocks,missing/nonfinite values and clean owned cleanup", async () => {
  const c = createEyeLink(options());
  try {
    await c.ready;
    const r = await c.read();
    assert.equal(r.records.length, 12);
    assert.equal(r.records[0].kind, "sample");
    const d = r.records[0].data;
    assert.equal(d.getTime, 9223372036854775807n);
    assert.ok(Object.is(d.getLeftEye.getGaze[0], -0));
    assert.equal(d.getLeftEye.getGaze[1], -32768);
    assert.ok(Number.isNaN(d.getLeftEye.getPupilSize));
    assert.equal(d.getHeadPositionX, Infinity);
    assert.equal(d.getRightEye, null);
    assert.equal(r.records[1].data.getText, "native\u0000message");
    assert.equal(r.records[2].kind, "lost");
    assert.deepEqual(r.records.at(-2).data.getButtons, [-1]);
    assert.equal(await c.read(), null);
    assert.equal(c.stats().lostMarkers, 1);
    assert.equal(c.stats().records, 12);
    assert.ok(c.stats().stderrBytes > 0); // SDK Python/C banners did not corrupt the wire.
    assert.equal(c.metadata().pupilUnit, "unknown");
  } finally {
    const r = await c.close();
    assert.equal(r.forced, false);
    assert.equal(r.processExited, true);
    assert.equal(r.recordingWasStarted, true);
    assert.equal(r.recordingStopped, true);
    assert.equal(r.connectionClosed, true);
    assert.equal(c.stats().receiveBufferBytes, 0);
  }
  const lines = (await log(1)).trim().split("\n");
  assert.equal(lines[0], "listener");
  assert.ok(lines.includes("open:1"));
  assert.ok(lines.includes("start:(0, 0, 1, 1)"));
  assert.deepEqual(lines.slice(-2), ["stop", "close"]);
  assert.equal(lines.filter((v) => v === "stop").length, 1);
});
test("one cursor and small demand batches consume original order without a background drain", async () => {
  const c = createEyeLink(options(20, { batchRecords: 2 }));
  try {
    await c.ready;
    await delay(30);
    assert.ok(!(await log(20)).includes("next\n"));
    const a = await c.read(),
      b = await c.read();
    assert.deepEqual(
      a.records.map((r) => r.sequence),
      [0, 1],
    );
    assert.deepEqual(
      b.records.map((r) => r.sequence),
      [2, 3],
    );
    assert.equal(b.records[0].kind, "lost");
  } finally {
    assert.equal((await c.close()).forced, false);
  }
});
test("busy/broadcast/nonidle connections never start recording;busy open never sends close to another owner", async () => {
  for (const mode of [2, 3, 4]) {
    const c = createEyeLink(options(mode));
    await assert.rejects(c.ready);
    const r = await c.close();
    assert.equal(r.recordingWasStarted, false);
    const lines = await log(mode);
    assert.ok(!lines.includes("start:"));
    assert.ok(!lines.includes("stop\n"));
    if (mode === 3) {
      assert.ok(!lines.includes("close\n"));
      assert.equal(r.forced, true);
    } else assert.equal(r.forced, false);
  }
});
test("partial and native-status startup failures stop the attempted recording exactly once and retain cleanup proof", async () => {
  for (const mode of [5, 14]) {
    const c = createEyeLink(options(mode));
    await assert.rejects(
      c.ready,
      (e) => e.code === "device" && (mode !== 5 || e.nativeStatus === 23),
    );
    const r = await c.close();
    assert.equal(r.forced, false);
    assert.equal(r.recordingStopped, true);
    const lines = (await log(mode)).trim().split("\n");
    assert.deepEqual(lines.slice(-2), ["stop", "close"]);
    assert.equal(lines.filter((v) => v === "stop").length, 1);
  }
});
test("queue threshold,unknown native code,invalid tuple and missing object failures settle with owned shutdown", async () => {
  for (const [mode, expected] of [
    [6, "capacity"],
    [7, "unsupported"],
    [15, "format"],
    [16, "format"],
    [19, "format"],
    [17, "device"],
  ]) {
    const c = createEyeLink(options(mode));
    await c.ready;
    await assert.rejects(c.read(), code(expected));
    if (mode === 7) assert.equal(c.lastFailure.nativeStatus, 15);
    const r = await c.close();
    assert.equal(r.forced, false);
    assert.equal(r.failure.code, expected);
  }
});
test("disconnect and external recording-abort state are detected before another data pull", async () => {
  const c = createEyeLink(options(9));
  await c.ready;
  await c.read();
  await assert.rejects(c.read(), code("device"));
  assert.equal((await c.close()).forced, false);
});
test("failed stop or close remains explicit even after the owned process exits", async () => {
  for (const mode of [10, 11]) {
    const c = createEyeLink(options(mode));
    await c.ready;
    const r = await c.close();
    assert.equal(r.forced, true);
    assert.equal(r.processExited, true);
    assert.equal(r.recordingStopped, mode !== 10);
    assert.equal(r.connectionClosed, mode !== 11);
    assert.equal(r.connectionCloseStatus, mode === 11 ? 9 : 0);
  }
});
test("deadline and abort bound hung SDK calls;only owned helper is terminated", async () => {
  const c = createEyeLink(options(12, { timeoutMs: 200, closeTimeoutMs: 100 }));
  await assert.rejects(c.ready, code("deadline"));
  assert.equal((await c.close()).forced, true);
  const controller = new AbortController(),
    d = createEyeLink(
      options(13, { signal: controller.signal, closeTimeoutMs: 100 }),
    );
  await d.ready;
  const read = d.read();
  await delay(30);
  controller.abort();
  await assert.rejects(read, code("aborted"));
  assert.equal((await d.close()).forced, true);
});
test("same endpoint is leased through startup and released only after the helper actually exits", async () => {
  const c = createEyeLink(options(21));
  assert.throws(() => createEyeLink(options(21)), code("ownership"));
  await c.ready;
  await c.close();
  const d = createEyeLink(options(21));
  await d.ready;
  assert.equal((await d.close()).forced, false);
});
test("idle lease closes recording and exits without a keepalive or abandoned background collector", async () => {
  const c = createEyeLink(options(22, { leaseMs: 1000 }));
  await c.ready;
  for (let i = 0; i < 150 && !c.closed; i++) await delay(20);
  assert.equal(c.closed, true);
  assert.equal((await c.close()).forced, false);
  assert.ok(!(await log(22)).includes("next\n"));
});
test("overlapping native reads reject busy without shutting down the first valid pull", async () => {
  const c = createEyeLink(options(23));
  await c.ready;
  const a = c.read();
  await assert.rejects(c.read(), code("busy"));
  await a;
  assert.equal(c.closed, false);
  assert.equal((await c.close()).forced, false);
});
test("common minimal workflow pins registration,retains mixed raw,typed native diagnostics and close receipt", async () => {
  const opts = options(24),
    definition = eyeLinkDevice(opts);
  opts.address = "10.99.0.99";
  const d = createHealthApi({ eyes: definition }).device("eyes");
  assert.notEqual((await d.setup({ address: "10.99.0.98" })).status, "ready");
  await d.start({});
  const p = await d.getPupil();
  assert.equal(p.status, "ok");
  assert.equal(p.data.pupil.unit, "native-arbitrary");
  assert.equal(p.raw.records[2].kind, "lost");
  assert.equal(d.api.connection().metadata().address, "10.99.0.24");
  assert.equal(d.api.connection().stats().lostMarkers, 1);
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.forced, false);
});
test("invalid host options and accessors reject before process acquisition", () => {
  let called = false;
  const getter = options();
  Object.defineProperty(getter, "address", {
    enumerable: true,
    get() {
      called = true;
      return "10.99.0.1";
    },
  });
  for (const o of [
    getter,
    options(1, { recording: "external" }),
    options(1, { address: "localhost" }),
    options(1, { address: "010.99.0.1" }),
    options(1, { batchRecords: 33 }),
    options(1, { maxQueuedRecords: Infinity }),
    options(1, { pythonExecutable: "python" }),
    options(1, { unknown: true }),
    options(1, { signal: undefined }),
  ])
    assert.throws(() => createEyeLink(o), code("input"));
  assert.equal(called, false);
  assert.throws(
    () => eyeLinkDevice(options(1, { signal: new AbortController().signal })),
    code("input"),
  );
});
test("already-aborted setup never starts a helper or holds an endpoint lease", () => {
  const controller = new AbortController();
  controller.abort();
  assert.throws(
    () => createEyeLink(options(25, { signal: controller.signal })),
    code("aborted"),
  );
});

test("missing interpreter rejects startup and releases its endpoint without loading any SDK", async () => {
  const c = createEyeLink(
    options(27, {
      pythonExecutable: join(
        tmpdir(),
        "health-codec-nonexistent-eyelink-python.exe",
      ),
    }),
  );
  await assert.rejects(c.ready, code("backend-missing"));
  assert.equal((await c.close()).processExited, true);
});
