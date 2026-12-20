import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createDsiSdk, dsiSdkDevice } from "health-codec-node/dsi/sdk";
import { createHealthApi } from "health-codec/api";
import { pythonPath } from "./plux-test-runtime.mjs";
export const options = (scenario = "normal", extra = {}) => ({
  pythonExecutable: pythonPath,
  libraryPath: join(tmpdir(), scenario + ".dll"),
  librarySha256: "a".repeat(64),
  expectedApiVersion: "1.13.1",
  bridgePath: fileURLToPath(
    new URL("./dsi_sdk_acquisition_fixture.py", import.meta.url),
  ),
  source: {
    targetUserId: "fixture-owner",
    connectionId: "dsi-direct",
    deviceId: "board7",
    transport: "serial",
  },
  port: "COM_TEST",
  expectedSerial: 7,
  expectedSampleRateHz: 300,
  expectedFilterMode: 2,
  montage: "C3-A2,EMG,TRG",
  reference: "A2",
  autoswap: false,
  signalBufferSeconds: 1,
  impedanceBufferSeconds: 1,
  queueSamples: 16,
  batchSamples: 2,
  firstDataTimeoutMs: 200,
  timeoutMs: 3000,
  closeTimeoutMs: 1000,
  ...extra,
});
test("foreground DSI preserves full native metadata,raw doubles,callback clocks and exact size_t diagnostics", async () => {
  const c = createDsiSdk(options());
  try {
    const { metadata: m } = await c.ready;
    assert.equal(m.channels[0].expression.utf8, "C3-A2");
    assert.equal(m.sources[1].name.bytes[0], 255);
    assert.equal(m.sources[1].name.utf8, null);
    assert.equal(m.sources[1].gain, Infinity);
    const r = await c.read();
    assert.equal(r.sampleCount, 2);
    assert.ok(Object.is(r.samples[0], -0));
    assert.ok(Number.isNaN(r.samples[6]));
    assert.equal(r.samples[1], 16777218);
    assert.equal(r.samples[4], 4294967295);
    assert.equal(r.samples[5], 2.999);
    assert.equal(r.queue.bufferedSamples, 1);
    const next = await c.read();
    assert.equal(next.sampleCount, 1);
    assert.equal(next.samples[0], Infinity);
    assert.equal(next.samples[5], 2.997);
    assert.equal((await c.getStatus()).overflowedSamples, (1n << 54n) + 3n);
    assert.equal(c.runtime().deviceOpened, false);
    const clone = c.metadata();
    clone.channels[0].name.bytes.fill(0);
    assert.equal(c.metadata().channels[0].name.utf8, "C3");
  } finally {
    const r = await c.close();
    assert.equal(r.forced, false);
    assert.equal(r.processExited, true);
    assert.equal(r.callbackDetached, true);
    assert.equal(r.acquisitionStopAcknowledged, true);
    assert.equal(r.handleClosed, true);
    assert.equal(r.standaloneRecordingStopped, false);
  }
});
test("familiar selected handles share owned raw rows and one cursor with concrete native diagnostics", async () => {
  const b = createHealthApi({
    b: dsiSdkDevice({ eeg: [0], emg: [1] }, options()),
  }).device("b");
  try {
    await b.start({});
    const r = await b.getEeg();
    assert.equal(r.status, "ok");
    assert.equal(r.data.eeg.channels[0].values, r.raw.channelRows[0]);
    assert.equal(r.data.eeg.packetTimes, r.raw.packetTimes);
    assert.equal(r.raw.sourceRows[1][0], 4294967295);
    assert.equal(r.data.eeg.unit, "device-native");
    assert.equal(r.raw.metadata.acquisitionMode, 1);
    assert.equal((await b.getEmg()).data.emg.sampleCount, 1);
    assert.equal(
      typeof (await b.api.connection().getStatus()).channels[0].capacitySamples,
      "bigint",
    );
    assert.equal((await b.getEcg()).status, "unsupported");
  } finally {
    await b.disconnect();
  }
});
for (const [scenario, code] of [
  ["wrong-serial", "ownership"],
  ["missing-acquisition", "backend-version"],
  ["wrong-callback-handle", "ownership"],
  ["foreign-thread", "ownership"],
  ["overflow", "capacity"],
  ["callback-error", "device"],
])
  test(
    "DSI " + scenario + " fails closed without a published partial frame",
    async () => {
      const c = createDsiSdk(options(scenario));
      await assert.rejects(c.ready, (e) => e.code === code);
      const r = await c.close();
      assert.equal(r.processExited, true);
      assert.equal(r.handleClosed, true);
      if (scenario === "callback-error")
        assert.equal(
          new TextDecoder().decode(r.errors[0].bytes),
          "getter failed",
        );
      if (scenario === "overflow") assert.equal(r.hostOverflowed, true);
    },
  );
test("readback rate/filter pins fail before callback start and sampling writes", async () => {
  for (const extra of [
    { expectedSampleRateHz: 1000 },
    { expectedFilterMode: 3 },
  ]) {
    const c = createDsiSdk(options("normal", extra));
    await assert.rejects(c.ready, (e) => e.code === "metadata");
    const r = await c.close();
    assert.equal(r.acquisitionStopAttempted, false);
  }
});
test("native stop error is distinct from handle close and original error bytes survive cleanup", async () => {
  const c = createDsiSdk(options("failed-stop"));
  await c.ready;
  const r = await c.close();
  assert.equal(r.acquisitionStopAcknowledged, false);
  assert.equal(r.handleClosed, true);
  assert.equal(r.forced, true);
  assert.equal(new TextDecoder().decode(r.errors[0].bytes), "stop rejected");
});
test("first-data wait is bounded and a per-port lease releases only after actual helper exit", async () => {
  const c = createDsiSdk(options("empty", { firstDataTimeoutMs: 40 }));
  assert.throws(
    () => createDsiSdk(options()),
    (e) => e.code === "ownership",
  );
  await assert.rejects(c.ready, (e) => e.code === "deadline");
  assert.equal((await c.close()).processExited, true);
  const next = createDsiSdk(options());
  await next.ready;
  await next.close();
});
test("native host rejects setup/runtime guesses before opening a process", () => {
  for (const extra of [
    { expectedApiVersion: "current" },
    { port: "" },
    { reference: undefined },
    { autoswap: 1 },
    { signalBufferSeconds: 0 },
    { expectedSerial: -1 },
    { queueSamples: 1 },
    { unexpected: true },
  ])
    assert.throws(() => createDsiSdk(options("normal", extra)));
  assert.throws(() => dsiSdkDevice({ eeg: [2], emg: [2] }, options()));
});
test("one active read and sixteen queued native requests stay bounded", async () => {
  const c = createDsiSdk(options());
  try {
    const first = c.read();
    await assert.rejects(c.read(), (e) => e.code === "busy");
    await first;
    const pending = Array.from({ length: 16 }, () => c.getStatus());
    await assert.rejects(c.getStatus(), (e) => e.code === "busy");
    await Promise.all(pending);
  } finally {
    await c.close();
  }
});
test("active abort reports forced close for a stalled C owner without a hidden restart", async () => {
  const controller = new AbortController(),
    c = createDsiSdk(
      options("stall", { signal: controller.signal, closeTimeoutMs: 100 }),
    ),
    timer = setTimeout(() => controller.abort(), 200);
  try {
    await assert.rejects(c.ready, (e) => e.code === "aborted");
    assert.equal((await c.close()).forced, true);
  } finally {
    clearTimeout(timer);
    await c.close();
  }
});
