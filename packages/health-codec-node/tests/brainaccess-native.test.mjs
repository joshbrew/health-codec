import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { createHealthApi } from "health-codec/api";
import {
  inspectBrainAccessRuntime,
  inspectBrainAccessDevice,
  discoverBrainAccessSdk,
  createBrainAccessSdk,
  brainAccessSdkDevice,
} from "health-codec-node/brainaccess/sdk";
import { pythonPath } from "./plux-test-runtime.mjs";
const source = {
  targetUserId: "owner",
  connectionId: "native-c",
  deviceId: "selected",
  transport: "native",
};
const bridgePath = fileURLToPath(
  new URL("./brainaccess_native_fixture.py", import.meta.url),
);
const options = (scenario = "normal", extra = {}) => ({
  pythonExecutable: pythonPath,
  libraryPath: join(tmpdir(), scenario + ".dll"),
  bridgePath,
  source,
  deviceName: "BA TEST 007",
  expectedSerial: 7n,
  channels: [
    { channelId: 1, label: "C3" },
    { channelId: 2, label: "C4" },
    { channelId: 65535, label: "native-extra" },
  ],
  transitionTimeoutMs: 200,
  timeoutMs: 3000,
  closeTimeoutMs: 15000,
  ...extra,
});
const runtime = (o) =>
  Object.fromEntries(
    Object.entries(o).filter(([k]) =>
      [
        "pythonExecutable",
        "libraryPath",
        "bridgePath",
        "transitionTimeoutMs",
        "timeoutMs",
        "closeTimeoutMs",
        "leaseMs",
        "signal",
        "maxDevices",
      ].includes(k),
    ),
  );
const code = (c) => (e) => e.code === c;
const tick = () => new Promise((r) => setTimeout(r, 0));

test("controls are absent by default and explicit grants expose only requested native methods", async () => {
  const c = createBrainAccessSdk(options());
  try {
    await c.ready;
    for (const k of [
      "annotate",
      "clearAnnotations",
      "setChargingSettings",
      "pause",
      "resume",
    ])
      assert.equal(k in c, false);
    assert.deepEqual(
      { ...(await c.getChargingSettings()) },
      {
        enabledOnWhileCharging: false,
        sleepTimeoutMinutes: 200,
      },
    );
    const plan = c.getCapturePlan();
    plan.channels[0].label = "mutated";
    assert.equal(c.getCapturePlan().channels[0].label, "C3");
    assert.equal(plan.verification, "requested-plan-only");
  } finally {
    await c.close();
  }
});

test("granted annotations and charging report native acceptance/readback without invented verification", async () => {
  const c = createBrainAccessSdk(
    options("normal", {
      controls: ["annotate", "clearAnnotations", "charging"],
    }),
  );
  try {
    await c.ready;
    assert.equal("pause" in c, false);
    assert.deepEqual(
      { ...(await c.annotate("session marker")) },
      {
        nativeStatus: 0,
        accepted: true,
        clock: "device-sample-number-no-utc",
      },
    );
    assert.deepEqual(
      { ...(await c.clearAnnotations()) },
      {
        invocationCompleted: true,
        clearedVerified: false,
      },
    );
    assert.equal((await c.getAnnotations()).total, 0);
    const result = await c.setChargingSettings({
      enabledOnWhileCharging: true,
      sleepTimeoutMinutes: 255,
    });
    assert.equal(result.accepted, true);
    assert.equal(result.matchesRequested, true);
    assert.equal(result.readback.sleepTimeoutMinutes, 255);
    for (const value of ["", "\0", "é", "a".repeat(1025)])
      assert.throws(() => c.annotate(value), code("input"));
    assert.equal(c.closed, false);
  } finally {
    await c.close();
  }
});

test("charging readback drift remains visible while native annotation errors preserve exact status", async () => {
  const c = createBrainAccessSdk(
    options("charging-drift", { controls: ["charging"] }),
  );
  try {
    await c.ready;
    const r = await c.setChargingSettings({
      enabledOnWhileCharging: true,
      sleepTimeoutMinutes: 20,
    });
    assert.equal(r.matchesRequested, false);
    assert.equal(r.readback.sleepTimeoutMinutes, 200);
  } finally {
    await c.close();
  }
  const failed = createBrainAccessSdk(
    options("annotate-error", { controls: ["annotate"] }),
  );
  await failed.ready;
  await assert.rejects(
    failed.annotate("note"),
    (e) => e.code === "device" && e.nativeStatus === 3,
  );
  await failed.close();
});

test("pause/resume is idempotent,discards buffered data explicitly and preserves one source sequence", async () => {
  const c = createBrainAccessSdk(
    options("normal", {
      controls: ["stream"],
      channels: [
        { channelId: 1, label: "C3", gain: 12, bias: true },
        { channelId: 2, label: "C4", gain: 4 },
        { channelId: 65535, label: "raw" },
      ],
    }),
  );
  try {
    await c.ready;
    assert.equal((await c.pause()).discardedChunks, 1);
    assert.equal((await c.pause()).changed, false);
    assert.equal(await c.read(), null);
    assert.equal((await c.getStatus()).streaming, false);
    assert.equal((await c.resume()).episode, 1);
    assert.equal((await c.resume()).changed, false);
    assert.equal((await c.read()).sequence, 1);
    assert.equal((await c.getStatus()).streaming, true);
  } finally {
    await c.close();
  }
});

test("immutable startup config and impedance raw access preserve C enum rates and refuse voltage getters", async () => {
  const extra = {
    coreConfig: {
      chunkSize: 50,
      logLevel: 4,
      appendLogs: false,
      threadIdsEnabled: true,
    },
    sampleRateHz: 500,
    impedanceMode: "hz31_2",
    channels: [
      { channelId: 1, label: "bias", bias: true, gain: 6 },
      { channelId: 2, label: "C4" },
      { channelId: 65535, label: "raw" },
    ],
  };
  const c = createBrainAccessSdk(options("normal", extra));
  try {
    const ready = await c.ready;
    assert.equal(ready.metadata.sampleRateHz, 500);
    assert.equal(ready.metadata.measurementMode, "impedance-excitation");
    const cfg = await c.getCoreConfig();
    assert.equal(cfg.chunkSize, 50n);
    assert.equal(cfg.logLevel, 4);
    assert.equal(cfg.appendLogs, false);
    assert.equal(cfg.threadIdsEnabled, true);
    assert.equal((await c.read()).sampleCount, 4);
  } finally {
    await c.close();
  }
  const definition = brainAccessSdkDevice(
    { eeg: [1] },
    options("normal", extra),
  );
  const board = createHealthApi({ board: definition }).device("board");
  await assert.rejects(board.start({}), (e) => e.code === "source-error");
  await board.disconnect();
});

test("malformed grants/plans reject before spawning and rejected config/changed resumed types close the helper", async () => {
  for (const extra of [
    { controls: ["stream", "stream"] },
    { controls: ["firmware"] },
    { coreConfig: {} },
    { coreConfig: { updatePath: "firmware" } },
    { coreConfig: { chunkSize: 0 } },
    { impedanceMode: "hz7_8" },
    { channels: [{ channelId: 1, label: "x", gain: 3 }] },
  ])
    assert.throws(
      () => createBrainAccessSdk(options("normal", extra)),
      code("input"),
    );
  const c = createBrainAccessSdk(
    options("config-error", { coreConfig: { chunkSize: 50 } }),
  );
  await assert.rejects(
    c.ready,
    (e) => e.code === "device" && e.nativeStatus === 4,
  );
  await c.close();
  const drift = createBrainAccessSdk(
    options("resume-drift", { controls: ["stream"] }),
  );
  await drift.ready;
  await drift.pause();
  await assert.rejects(drift.resume(), code("format"));
  await drift.close();
});

test("nonzero native shutdown status is retained and cannot claim clean closure", async () => {
  const c = createBrainAccessSdk(options("close-error"));
  await c.ready;
  const result = await c.close();
  assert.equal(result.coreCloseStatus, 8);
  assert.equal(result.forced, true);
  assert.equal(result.processExited, true);
});

test("explicit runtime inspection loads no SDK core and verifies38 symbols and pinned64bit layouts", async () => {
  const r = await inspectBrainAccessRuntime(runtime(options()));
  assert.equal(r.profile, "brainaccess-c-3.6.1");
  assert.equal(r.symbols.length, 38);
  assert.equal(r.structSizes.ChargingSettings, 2);
  assert.equal(r.structSizes.CoreConfig, 432);
  assert.equal(r.vendorPythonImported, false);
});

test("a read-only device inspection obtains an exact serial without starting a stream", async () => {
  const result = await inspectBrainAccessDevice({
    ...runtime(options()),
    deviceName: "BA TEST 007",
  });
  assert.equal(result.deviceInfo.serialNumber, 7n);
  assert.equal(result.features.electrodeCount, 2);
  assert.equal(result.close.forced, false);
  const c = createBrainAccessSdk(options());
  await c.ready;
  await assert.rejects(
    inspectBrainAccessDevice({
      ...runtime(options()),
      deviceName: "BA TEST 007",
    }),
    code("ownership"),
  );
  await c.close();
});
test("explicit isolated SDK scan preserves native name/MAC bytes,invalid UTF8,core config and clean close", async () => {
  const r = await discoverBrainAccessSdk(runtime(options()));
  assert.equal(r.devices.length, 2);
  assert.equal(r.devices[0].name.text, "BA TEST 007");
  assert.equal(r.devices[1].name.text, null);
  assert.deepEqual([...r.devices[1].name.bytes], [255]);
  assert.equal(r.coreConfig.logBufferSize, 42n);
  assert.equal(r.coreConfig.chunkSize, 25n);
  assert.equal(r.coreConfig.logPath.bytes.length, 200);
  assert.equal(r.close.processExited, true);
  assert.equal(r.close.forced, false);
});
test("actual ctypes callback copies preserve source dtypes,small and max size_t words and reused native storage", async () => {
  const c = createBrainAccessSdk(options());
  try {
    const ready = await c.ready;
    assert.equal(ready.metadata.deviceInfo.serialNumber, 7n);
    assert.equal(c.runtime().sizeTBits, 64);
    const row = await c.read();
    assert.equal(row.rows.length, 13);
    assert.equal(row.rows[0][0], 18446744073709551615n);
    assert.ok(row.rows[0] instanceof BigUint64Array);
    assert.ok(row.rows[1] instanceof Float32Array);
    assert.ok(row.rows[2] instanceof Float64Array);
    assert.ok(row.rows[3] instanceof Uint8Array);
    assert.ok(Number.isNaN(row.rows[1][1]));
    assert.ok(Object.is(row.rows[1][0], -0));
    assert.equal(row.rows[2][3], Number.MIN_VALUE);
    assert.equal(row.rows[4][2], 255);
    assert.equal(typeof row.receivedTimeNs, "bigint");
    assert.equal(await c.read(), null);
  } finally {
    const close = await c.close();
    assert.equal(close.forced, false);
    assert.equal(close.nativeStreamStopped, true);
    assert.equal(close.deviceRecordingStopped, false);
    assert.equal(close.managerFreed, true);
    assert.equal(close.processExited, true);
  }
});
test("async connect/start callbacks and first data are awaited before readiness", async () => {
  const c = createBrainAccessSdk(options("delayed"));
  let settled = false;
  c.ready.then(() => (settled = true));
  await tick();
  assert.equal(settled, false);
  await c.ready;
  assert.equal((await c.read()).sampleCount, 4);
  await c.close();
});
test("native status pins identity and reports source queue without inventing hardware loss", async () => {
  const c = createBrainAccessSdk(options());
  try {
    await c.ready;
    const s = await c.getStatus();
    assert.equal(s.connected, true);
    assert.equal(s.streaming, true);
    assert.equal(s.deviceInfo.serialNumber, 7n);
    assert.equal(s.queue.queuedChunks, 1);
    assert.equal(s.queue.discardedChunks, 0);
    assert.equal(typeof s.receivedTimeNs, "bigint");
    await c.read();
    assert.equal((await c.getStatus()).queue.deliveredChunks, 1);
  } finally {
    await c.close();
  }
});

test("status queries serialize beside one raw read with a bounded16-operation budget", async () => {
  const c = createBrainAccessSdk(options());
  try {
    await c.ready;
    const first = c.read(),
      busy = assert.rejects(c.read(), code("busy"));
    const [row, battery, config] = await Promise.all([
      first,
      c.getBattery(),
      c.getCoreConfig(),
    ]);
    await busy;
    assert.equal(row.rows[0][0], 18446744073709551615n);
    assert.equal(battery.level, 72);
    assert.equal(config.chunkSize, 25n);
    const results = await Promise.allSettled(
      Array.from({ length: 32 }, () => c.getStatus()),
    );
    assert.equal(
      results.filter((r) => r.status === "rejected" && r.reason.code === "busy")
        .length,
      16,
    );
    assert.equal(c.closed, false);
    assert.equal(c.stats().pendingOperations, 0);
    assert.equal(c.stats().maxPendingOperations, 16);
  } finally {
    await c.close();
  }
});
test("cached battery reads retain callback provenance and untouched native cache values", async () => {
  for (const scenario of ["normal", "battery-unreported"]) {
    const c = createBrainAccessSdk(options(scenario));
    try {
      await c.ready;
      const b = await c.getBattery();
      assert.equal(b.level, 72);
      assert.equal(
        b.freshness,
        scenario === "normal"
          ? "callback-observed"
          : "cached-before-any-update",
      );
      assert.equal(b.lastUpdate !== null, scenario === "normal");
      if (b.lastUpdate)
        assert.equal(typeof b.lastUpdate.receivedTimeNs, "bigint");
    } finally {
      await c.close();
    }
  }
});
test("native annotations keep exact sample counters,raw invalid ASCII and bounded pages", async () => {
  const c = createBrainAccessSdk(options());
  try {
    await c.ready;
    const a = await c.getAnnotations({ limit: 1 });
    assert.equal(a.total, 2);
    assert.equal(a.records[0].sampleNumber, 18446744073709551615n);
    assert.equal(a.records[0].annotation.text, "native-note");
    const b = await c.getAnnotations({ offset: 1, limit: 1 });
    assert.equal(b.records[0].sampleNumber, 7n);
    assert.equal(b.records[0].annotation.text, null);
    assert.deepEqual([...b.records[0].annotation.bytes], [255]);
    assert.throws(() => c.getAnnotations({ limit: 257 }), code("input"));
    assert.equal(c.closed, false);
  } finally {
    await c.close();
  }
});
test("read-only log access requires a pinned host path and returns bounded original bytes", async () => {
  const dir = await mkdtemp(join(tmpdir(), "health-codec-brainaccess-log-")),
    log = join(dir, "fixture.log");
  await writeFile(log, Uint8Array.of(0, 255, 1, 2, 3));
  const c = createBrainAccessSdk(
    options("normal", { libraryPath: join(dir, "normal.dll"), logPath: log }),
  );
  try {
    await c.ready;
    const r = await c.readLog({ offset: 1, maxBytes: 2 });
    assert.equal(r.exists, true);
    assert.deepEqual([...r.bytes], [255, 1]);
    assert.equal(r.sizeAtRead, 5n);
    assert.equal(r.nextOffset, 3);
    assert.equal(r.eof, false);
    assert.equal(typeof r.modifiedTimeNs, "bigint");
    assert.throws(() => c.readLog({ path: log }), code("input"));
  } finally {
    await c.close();
    assert.ok(
      dir === resolve(dir) &&
        dir.startsWith(join(tmpdir(), "health-codec-brainaccess-log-")),
    );
    await rm(dir, { recursive: true, force: true });
  }
  const ungranted = createBrainAccessSdk(options());
  try {
    await ungranted.ready;
    assert.throws(() => ungranted.readLog(), code("unsupported"));
    assert.equal(ungranted.closed, false);
  } finally {
    await ungranted.close();
  }
});
test("common native registration stays inert and exposes precise SDK methods and raw/common ownership", async () => {
  const d = brainAccessSdkDevice({ eeg: [2, 1], gyroscope: true }, options()),
    b = createHealthApi({ b: d }).device("b");
  assert.equal(d.api.stats().pulls, 0);
  await b.start({});
  try {
    const p = await b.getProfile();
    assert.equal(p.data.profile.deviceInfo.serialNumber, 7n);
    const r = await b.getEeg();
    assert.equal(r.status, "ok");
    assert.equal(r.data.eeg.channels[0].values, r.raw.rows[2]);
    assert.equal((await b.api.connection().getBattery()).level, 72);
  } finally {
    await b.disconnect();
    assert.equal(d.api.lastCloseResult.nativeStreamStopped, true);
  }
});
test("native leases reject a second owner until the actual helper process exits", async () => {
  const c = createBrainAccessSdk(options());
  await c.ready;
  assert.throws(() => createBrainAccessSdk(options()), code("ownership"));
  await c.close();
  const next = createBrainAccessSdk(options());
  await next.ready;
  await next.close();
});
test("invalid host options and setup inputs cannot choose a different runtime or identity", async () => {
  for (const patch of [
    { pythonExecutable: "python" },
    { libraryPath: "bacore.dll" },
    { expectedSerial: 7 },
    { deviceName: "Δ" },
    {
      channels: [
        { channelId: 1, label: "A" },
        { channelId: 1, label: "B" },
      ],
    },
    { sampleRateHz: 123 },
    { maxBufferedChunks: 0 },
  ])
    assert.throws(
      () => createBrainAccessSdk(options("normal", patch)),
      code("input"),
    );
  const d = brainAccessSdkDevice({ eeg: [1] }, options());
  await assert.rejects(
    d.setup(
      { libraryPath: "elsewhere" },
      { signal: new AbortController().signal },
    ),
  );
});

test("missing Python or native libraries fail explicitly without an installation or fallback", async () => {
  const missingLibrary = options("missing-native-library");
  delete missingLibrary.bridgePath;
  const c = createBrainAccessSdk(missingLibrary);
  await assert.rejects(c.ready, code("backend-missing"));
  await c.close();
  const missingPython = createBrainAccessSdk(
    options("normal", {
      pythonExecutable: join(
        tmpdir(),
        "health-codec-no-such-brainaccess-python.exe",
      ),
    }),
  );
  await assert.rejects(missingPython.ready, code("backend-missing"));
  assert.equal((await missingPython.close()).processExited, true);
});
test("wrong version/serial,native incompatible status and unknown row map/rate fail instead of fallback", async () => {
  for (const [scenario, expected] of [
    ["version", "backend-version"],
    ["serial", "ownership"],
    ["connect-status", "device"],
    ["rate-hz", "format"],
    ["bad-type", "format"],
    ["null-row", "format"],
  ]) {
    const c = createBrainAccessSdk(options(scenario));
    try {
      await assert.rejects(c.ready, code(expected));
      if (scenario === "connect-status")
        assert.equal(c.lastFailure.nativeStatus, 2);
    } finally {
      await c.close();
    }
  }
  const missing = createBrainAccessSdk(
    options("normal", { channels: [{ channelId: 1, label: "only-known" }] }),
  );
  await assert.rejects(missing.ready, code("format"));
  await missing.close();
});
test("never-completed native transitions and first data enforce deadlines with explicit uncertain cleanup", async () => {
  for (const scenario of ["connect-timeout", "no-data"]) {
    const c = createBrainAccessSdk(
      options(scenario, { transitionTimeoutMs: 30 }),
    );
    await assert.rejects(c.ready, code("deadline"));
    const close = await c.close();
    assert.equal(close.processExited, true);
    if (scenario === "connect-timeout") {
      assert.equal(close.forced, true);
      assert.equal(close.quarantined, true);
    }
  }
});
test("bounded callback count/bytes overflow wakes the helper and fails without overwriting", async () => {
  for (const extra of [{ maxBufferedChunks: 1 }, { maxBufferedBytes: 4096 }]) {
    const c = createBrainAccessSdk(options("overflow", extra));
    await c.ready;
    await c.read();
    await c.getAnnotations().catch(() => {});
    for (let i = 0; i < 20 && !c.closed; i++) await tick();
    assert.equal(c.closed, true);
    assert.equal(c.lastFailure.code, "capacity");
    await c.close();
  }
});
test("native disconnects and excessive native annotation/scan counts fail closed", async () => {
  const c = createBrainAccessSdk(options("annotations-overflow"));
  await c.ready;
  await assert.rejects(c.getAnnotations(), code("capacity"));
  await c.close();
  const disconnected = createBrainAccessSdk(options("disconnect"));
  await disconnected.ready;
  await disconnected.getAnnotations().catch(() => {});
  for (let i = 0; i < 20 && !disconnected.closed; i++) await tick();
  assert.equal(disconnected.closed, true);
  await disconnected.close();
  await assert.rejects(
    discoverBrainAccessSdk(runtime(options("scan-overflow"))),
    code("capacity"),
  );
});
test("unacknowledged stop is quarantined and never claims a clean native stop", async () => {
  const c = createBrainAccessSdk(
    options("stop-timeout", { transitionTimeoutMs: 30 }),
  );
  await c.ready;
  const close = await c.close();
  assert.equal(close.forced, true);
  assert.equal(close.nativeStreamStopped, false);
  assert.equal(close.quarantined, true);
  assert.equal(close.managerFreed, false);
});
test("abort during an asynchronous startup closes the owned helper without a reconnect", async () => {
  const controller = new AbortController(),
    c = createBrainAccessSdk(
      options("connect-timeout", {
        signal: controller.signal,
        transitionTimeoutMs: 1000,
      }),
    ),
    failure = assert.rejects(c.ready, code("aborted"));
  controller.abort();
  await failure;
  const r = await c.close();
  assert.equal(r.processExited, true);
  assert.equal(c.closed, true);
});
