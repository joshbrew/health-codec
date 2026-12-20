import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  openDsiSdk,
  createDsiSdk,
  dsiSdkSourceSelections,
} from "health-codec-node/dsi/sdk";
import { pythonPath } from "./plux-test-runtime.mjs";
const options = (scenario = "normal", extra = {}) => ({
  pythonExecutable: pythonPath,
  libraryPath: join(tmpdir(), scenario + ".dll"),
  librarySha256: "a".repeat(64),
  expectedApiVersion: "1.13.1",
  bridgePath: fileURLToPath(
    new URL("./dsi_sdk_management_fixture.py", import.meta.url),
  ),
  source: {
    targetUserId: "fixture-owner",
    connectionId: "idle",
    deviceId: "board7",
    transport: "serial",
  },
  port: "COM_TEST",
  expectedSerial: 7,
  timeoutMs: 3000,
  closeTimeoutMs: 1000,
  ...extra,
});
async function using(fn, scenario = "normal", extra = {}) {
  const d = openDsiSdk(options(scenario, extra));
  try {
    await d.ready;
    await fn(d);
  } finally {
    await d.close();
  }
}
test("idle readiness exposes current native metadata and logs without starting acquisition or impedance", async () =>
  using(async (d) => {
    assert.equal(d.metadata().acquisitionMode, 0);
    assert.equal(d.metadata().impedanceDriverMode, 0);
    const logs = await d.readMessages();
    assert.equal(logs.records.length, 2);
    assert.equal(logs.records[1].message.bytes[8], 255);
    assert.equal(logs.records[1].message.utf8, null);
    assert.equal(d.runtime().deviceOpened, false);
  }));
test("explicit impedance start/pump/read/stop preserves source order,sentinels and separate CMF", async () =>
  using(async (d) => {
    await d.startImpedance();
    await d.pump(0);
    const r = await d.getImpedance([1, 0]);
    assert.deepEqual(
      r.sources.map((s) => s.sourceIndex),
      [1, 0],
    );
    assert.equal(r.sources[0].value, -1);
    assert.equal(r.sources[1].value, 1000001.25);
    assert.equal(r.commonModeFault.value, -2.5);
    assert.equal(r.driverMode, 1);
    assert.equal((await d.stopImpedance()).wasOwned, true);
    assert.equal((await d.getImpedance()).sources.length, 1);
  }));
test("battery indices are explicit and native text/unknown scalars remain unconverted", async () =>
  using(async (d) => {
    await d.queryBattery();
    await d.pump(0);
    const r = await d.getBattery([-1, 0, 3]);
    assert.deepEqual(
      r.levels.map((x) => x.value),
      [-1, 50.25, 53.25],
    );
    assert.equal(r.text.utf8, null);
    assert.equal(r.bluetoothInitialized, 1);
  }));
test("alarm peek versus consume and signed zero/native codes retain exact queue evidence", async () =>
  using(async (d) => {
    assert.equal((await d.getAlarms()).count, 3n);
    const r = await d.readAlarm({ remove: false });
    assert.equal(r.value, -2147483648);
    assert.equal(r.countAfter, 3n);
    await d.readAlarm({ remove: true });
    assert.equal((await d.readAlarm({ remove: true })).value, 0);
    await d.clearAlarms();
    assert.equal((await d.readAlarm({ remove: false })).value, null);
  }));
test("explicit montage/reference/name writes return requested values and fresh SDK snapshots", async () =>
  using(async (d) => {
    let r = await d.setMontage({
      montage: "other",
      reference: "A1",
      autoswap: false,
    });
    assert.equal(r.observed.reference.utf8, "A1");
    r = await d.setTraditionalReference({ autoswap: true });
    assert.equal(r.nativeResult.utf8, "A1/2+A2/2");
    await d.setChannelName({ channelIndex: 0, name: "renamed" });
    await d.setSourceName({ sourceIndex: 0, name: "new-source" });
    assert.equal(d.metadata().channels[0].name.utf8, "renamed");
    assert.equal(d.metadata().sources[0].name.utf8, "new-source");
    assert.equal(
      (await d.renameSource({ from: "x", to: "y" })).nativeResult,
      0,
    );
    assert.equal(
      (await d.addSourceAliases({ aliases: "native syntax" })).nativeResult,
      1,
    );
    await d.useNamingScheme({ scheme: "10-20" });
    await d.setDefaultReference({ expression: "A2", autoswap: false });
    await d.addMontageSource({ sourceIndex: 0 });
    await d.addMontageExpression({ expression: "Cz", autoswap: false });
    assert.equal(d.metadata().channels.length, 5);
    await d.forgetMontage();
    assert.equal(d.metadata().channels.length, 0);
    await d.setMontage({ montage: "C3", reference: "", autoswap: false });
    assert.equal(d.metadata().reference.utf8, "");
  }));
test("explicit buffer/controller/verbosity/native selection controls keep exact inputs", async () =>
  using(async (d) => {
    await d.setBufferDurations({ signalSeconds: 1, impedanceSeconds: 2 });
    await d.configureBatch({ sampleCount: 3, targetDelaySeconds: 0.25 });
    const r = await d.configureBufferingController({
      secondsBetweenUpdates: 1,
      smoothing: 0.5,
      P: -1,
      I: 0,
      D: 2,
    });
    assert.equal(r.requested.P, -1);
    await d.setVerbosity({ level: -7 });
    await d.flushBuffers();
    assert.equal(
      (await d.getSourceNames(dsiSdkSourceSelections.everything)).utf8,
      "native names",
    );
  }));
test("bounded native channel history is a destructive scalar FIFO without invented timestamps", async () =>
  using(async (d) => {
    const r = await d.readBufferedChannel({ channelIndex: 0, maxSamples: 2 });
    assert.ok(Object.is(r.samples[0], -0));
    assert.ok(Number.isNaN(r.samples[1]));
    assert.equal(r.countBefore, 3n);
    assert.equal(r.countAfter, 1n);
    assert.equal(r.clock, null);
    await d.flushChannelBuffer({ channelIndex: 0 });
    assert.equal(
      (await d.readBufferedChannel({ channelIndex: 0, maxSamples: 2 })).samples
        .length,
      0,
    );
    assert.equal(
      (await d.getSignals()).channels[0].calculatedRawValue,
      -120.25,
    );
  }));
test("processing stage metadata exposes names/current channel layout without opaque pointers", async () =>
  using(async (d) => {
    const r = await d.getProcessingStages();
    assert.equal(r.stages[0].name.utf8, "filter-stage");
    assert.equal(r.stages[0].channels[0].channelIndex, 0);
    assert.equal(Object.hasOwn(r.stages[0], "handle"), false);
  }));
test("message record/byte limits report whole-record loss and keep pending records in close", async () => {
  const d = openDsiSdk(options("log-flood", { maxLogRecords: 2 }));
  await d.ready;
  const logs = await d.readMessages(1);
  assert.equal(logs.observedMessages, 302n);
  assert.equal(logs.droppedMessages, 300n);
  assert.equal(logs.bufferedRecords, 1);
  const close = await d.close();
  assert.equal(close.messages.records.length, 1);
  assert.equal(close.messageCallbackDetached, true);
  assert.equal(close.forced, false);
});
test("oversized messages and native logging threads are bounded without DSP thread-affinity assumptions", async () => {
  await using(async (d) => {
    const logs = await d.readMessages();
    assert.equal(logs.oversizedMessages, 1n);
    assert.equal(logs.droppedMessages, 1n);
  }, "log-oversize");
  await using(async (d) => {
    assert.equal((await d.readMessages()).records.length, 3);
  }, "log-thread");
});
test("close stops only owned impedance/reset work and keeps distinct cleanup outcomes", async () => {
  const d = openDsiSdk(options());
  await d.ready;
  await d.startImpedance();
  await d.lockAnalogReset();
  const r = await d.close();
  assert.equal(r.impedanceStopAttempted, true);
  assert.equal(r.impedanceStopAcknowledged, true);
  assert.equal(r.analogResetReleaseAttempted, true);
  assert.equal(r.analogResetReleased, true);
  assert.equal(r.handleClosed, true);
  assert.equal(r.forced, false);
});
test("failed explicit stops/releases are preserved without automatic retry", async () => {
  for (const [scenario, start, stop, field] of [
    [
      "failed-impedance-stop",
      "startImpedance",
      "stopImpedance",
      "impedanceStopAcknowledged",
    ],
    [
      "failed-reset-release",
      "startAnalogReset",
      "releaseAnalogReset",
      "analogResetReleased",
    ],
  ]) {
    const d = openDsiSdk(options(scenario));
    await d.ready;
    await d[start]();
    await assert.rejects(d[stop](), (e) => e.code === "device");
    const r = await d.close();
    assert.equal(r[field], false);
    assert.equal(
      r[
        scenario === "failed-impedance-stop"
          ? "impedanceStopAttempted"
          : "analogResetReleaseAttempted"
      ],
      true,
    );
    assert.equal(r.handleClosed, true);
    assert.equal(r.forced, true);
    assert.ok(r.errors[0].bytes instanceof Uint8Array);
  }
});

test("failed message detach is distinct from native handle deletion", async () => {
  const d = openDsiSdk(options("failed-message-detach"));
  await d.ready;
  const r = await d.close();
  assert.equal(r.messageCallbackDetached, false);
  assert.equal(r.handleClosed, true);
  assert.equal(r.forced, true);
  assert.ok(r.errors.some((e) => e.bytes instanceof Uint8Array));
});

test("queued request validation retains owned input rather than later caller mutations", async () =>
  using(async (d) => {
    const ids = [-1, 0];
    const battery = d.getBattery(ids);
    ids[0] = 12;
    assert.deepEqual(
      (await battery).levels.map((v) => v.batteryIndex),
      [-1, 0],
    );
    const options = { remove: false };
    const alarm = d.readAlarm(options);
    options.remove = true;
    assert.equal((await alarm).removedRequested, false);
  }));
test("unknown/hidden/nonfinite/native-pointer options reject before native calls", async () =>
  using(async (d) => {
    for (const call of [
      () =>
        d.setMontage({
          montage: "a",
          reference: "b",
          autoswap: true,
          extra: 1,
        }),
      () => d.getBattery(),
      () => d.getImpedance([0, 0]),
      () => d.pump(Infinity),
      () => d.configureBatch({ sampleCount: 0, targetDelaySeconds: 0 }),
      () => d.setChannelName({ channelIndex: 0, name: "\0" }),
    ])
      assert.throws(call);
    assert.equal(d.closed, false);
  }));
test("management and live acquisition share the same per-port ownership lease", async () => {
  const d = openDsiSdk(options());
  await d.ready;
  assert.throws(
    () => openDsiSdk(options()),
    (e) => e.code === "ownership",
  );
  assert.throws(
    () =>
      createDsiSdk({
        ...options(),
        expectedSampleRateHz: 300,
        expectedFilterMode: 2,
        montage: "C3",
        reference: "",
        autoswap: false,
        signalBufferSeconds: 1,
        impedanceBufferSeconds: 1,
      }),
    (e) => e.code === "ownership",
  );
  await d.close();
  await using(async (d) => {
    await d.shutdown();
  });
});
