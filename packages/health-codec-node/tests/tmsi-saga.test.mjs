import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createHealthApi } from "health-codec/api";
import {
  createTmsiSaga,
  tmsiSagaDevice,
  inspectTmsiSagaRuntime,
  discoverTmsiSaga,
  inspectTmsiSagaDevice,
} from "health-codec-node/tmsi/saga";
import { pythonPath } from "./plux-test-runtime.mjs";
const source = {
    targetUserId: "owner",
    connectionId: "saga-c",
    deviceId: "selected",
    transport: "native",
  },
  bridgePath = fileURLToPath(
    new URL("./tmsi_saga_fixture.py", import.meta.url),
  );
const options = (scenario = "normal", extra = {}) => ({
  pythonExecutable: pythonPath,
  libraryPath: join(tmpdir(), scenario + ".dll"),
  librarySha256: "a".repeat(64),
  bridgePath,
  deviceId: 17,
  expectedSerial: 7,
  expectedDockSerial: 9,
  source,
  sampling: {
    disableAutoswitch: true,
    disableRepairLogging: true,
    disableAverageReference: true,
  },
  timeoutMs: 3000,
  closeTimeoutMs: 2000,
  firstDataTimeoutMs: 25,
  ...extra,
});
const runtime = (o) =>
  Object.fromEntries(
    Object.entries(o).filter(([k]) =>
      [
        "pythonExecutable",
        "libraryPath",
        "librarySha256",
        "bridgePath",
        "timeoutMs",
        "closeTimeoutMs",
        "leaseMs",
        "maxDevices",
        "dockInterface",
        "recorderInterface",
      ].includes(k),
    ),
  );
const code = (c) => (e) => e.code === c;

test("explicit SAGA runtime inspection reports the pinned declarations without discovery/open", async () => {
  const r = await inspectTmsiSagaRuntime(runtime(options()));
  assert.equal(r.profile, "tmsi-saga-python-interface-5.3.0.0-c");
  assert.equal(r.libraryVersion, null);
  assert.equal(r.symbols.length, 11);
  assert.equal(r.structSizes.TMSiDevList, 12);
  assert.equal(r.vendorPythonImported, false);
});
test("single discovery and read-only selected inspection preserve exact dock/recorder fields", async () => {
  const r = await discoverTmsiSaga(runtime(options()));
  assert.equal(r.devices[0].DRSerialNr, 7);
  assert.equal(r.devices[0].DSSerialNr, 9);
  assert.equal(r.close.forced, false);
  const inspected = await inspectTmsiSagaDevice({
    ...runtime(options()),
    deviceId: 17,
    expectedSerial: 7,
    expectedDockSerial: 9,
  });
  assert.equal(inspected.descriptor.channels.length, 5);
  assert.equal(inspected.descriptor.configuration.BaseSampleRateHz, 4000);
  assert.ok(
    inspected.descriptor.configuration.DeviceName instanceof Uint8Array,
  );
  assert.equal(inspected.close.samplingStopAcknowledged, false);
  assert.equal(inspected.close.forced, false);
});
test("native data retains exact NaN payload/status/counter words and first data before readiness", async () => {
  const c = createTmsiSaga(options());
  try {
    const { metadata } = await c.ready;
    assert.deepEqual(metadata.activeChannelIndices, [0, 1, 2, 3]);
    assert.equal(metadata.descriptor.channels[4].ChanDivider, -1);
    const a = await c.read(),
      b = await c.read();
    assert.deepEqual(
      [...new Uint32Array(a.samples.buffer)],
      [
        0x80000000, 0x7fc12345, 0x800000ff, 0xffffffff, 0x3fa00000, 1, 0,
        0x01000001,
      ],
    );
    assert.equal(a.sequence, 0);
    assert.equal(b.sequence, 1);
    assert.equal(typeof a.receivedTimeNs, "bigint");
    assert.equal(await c.read(), null);
  } finally {
    const r = await c.close();
    assert.equal(r.forced, false);
    assert.equal(r.samplingStopStatus, 0);
    assert.equal(r.deviceCloseStatus, 0);
    assert.equal(r.processExited, true);
    assert.equal(r.standaloneRecordingStopped, false);
  }
});
test("common SAGA definition stays inert with typed native tools and raw-word projection", async () => {
  const definition = tmsiSagaDevice({ eeg: [0], emg: [1] }, options()),
    b = createHealthApi({ b: definition }).device("b");
  await b.start({});
  try {
    const profile = await b.getProfile();
    profile.data.profile.descriptor.channels[0].UnitName.fill(99);
    const r = await b.getEeg();
    assert.equal(r.status, "ok");
    assert.equal(r.data.eeg.unit, "device-native");
    assert.equal(r.data.eeg.channels[0].values, r.raw.rows[0]);
    assert.equal(r.data.eeg.channels[0].declaredUnit, "V");
    assert.equal(r.raw.words[3][0], 0xffffffff);
    assert.equal(r.raw.words[1][0], 0x7fc12345);
    assert.ok(Object.is(r.data.eeg.channels[0].values[0], -0));
    const emg = await b.getEmg();
    assert.equal(emg.status, "ok");
    assert.equal(emg.data.emg.channels[0].sampleRateHz, 2000);
    assert.equal((await b.api.connection().getStatus()).status.DRSerialNr, 7);
  } finally {
    await b.disconnect();
  }
  assert.equal(definition.api.lastCloseResult.forced, false);
});
test("read-only full status/sensor reports preserve signed scalars,civil fields and opaque bytes", async () => {
  const c = createTmsiSaga(options());
  try {
    await c.ready;
    const r = await c.getFullStatus();
    assert.equal(r.batteries[0].BatAverageCurrent, -30);
    assert.equal(r.clock.Year, 126);
    assert.equal(r.clock.Month, 0);
    assert.equal(r.storage.UsedSizeMB, 2000);
    const s = await c.getSensors();
    assert.equal(s[0].SensorMetaData.length, 128);
    assert.equal(s[0].SensorID, -1);
    assert.equal((await c.getConfiguration()).channels[4].ChanDivider, -1);
    assert.equal("setConfiguration" in c, false);
  } finally {
    await c.close();
  }
});
test("impedance capture uses distinct native type/subset and cannot be exposed as EEG", async () => {
  const { sampling, ...o } = options();
  const c = createTmsiSaga({ ...o, mode: "impedance" });
  try {
    const r = await c.ready;
    assert.deepEqual(r.metadata.activeChannelIndices, [0, 2, 3]);
    const data = await c.read();
    assert.equal(data.dataType, 2);
    assert.equal(data.samples.length, 6);
  } finally {
    await c.close();
  }
  const definition = tmsiSagaDevice({ eeg: [0] }, { ...o, mode: "impedance" }),
    b = createHealthApi({ b: definition }).device("b");
  await assert.rejects(b.start({}));
  await b.disconnect();
});
test("one coordinator owner prevents discover/borrow while native acquisition is open", async () => {
  const c = createTmsiSaga(options());
  await c.ready;
  assert.throws(() => createTmsiSaga(options()), code("ownership"));
  await assert.rejects(discoverTmsiSaga(runtime(options())), code("ownership"));
  await c.close();
  const next = createTmsiSaga(options());
  await next.ready;
  await next.close();
});
test("one raw cursor and16-request budget serialize optional status calls", async () => {
  const c = createTmsiSaga(options());
  try {
    await c.ready;
    const r = c.read();
    await assert.rejects(c.read(), code("busy"));
    await r;
    const requests = await Promise.allSettled(
      Array.from({ length: 32 }, () => c.getStatus()),
    );
    assert.equal(
      requests.filter(
        (r) => r.status === "rejected" && r.reason.code === "busy",
      ).length,
      16,
    );
    assert.equal(c.closed, false);
    assert.equal(c.stats().pendingOperations, 0);
  } finally {
    await c.close();
  }
});
test("unknown flags,paths,hashes,setup overrides and missing explicit sampling choices reject before open", async () => {
  for (const extra of [
    { librarySha256: "guess" },
    { libraryPath: "relative.dll" },
    { recorderInterface: 1 },
    { sampling: { disableAutoswitch: true } },
    { mode: "guess" },
    {
      sampling: {
        disableAutoswitch: "yes",
        disableRepairLogging: true,
        disableAverageReference: true,
      },
    },
  ])
    assert.throws(
      () => createTmsiSaga(options("normal", extra)),
      code("input"),
    );
  const b = createHealthApi({
    b: tmsiSagaDevice({ eeg: [0] }, options()),
  }).device("b");
  await assert.rejects(b.start({ deviceId: 8 }));
});
test("busy native status never triggers takeover;bad rows/counts/modes and first-data timeout fail closed", async () => {
  for (const [scenario, expected] of [
    ["busy", "device"],
    ["channels-overflow", "format"],
    ["wrong-kind", "format"],
    ["count-overflow", "capacity"],
    ["no-data", "deadline"],
    ["missing-symbol", "backend-version"],
  ]) {
    const c = createTmsiSaga(options(scenario));
    try {
      await assert.rejects(c.ready, code(expected));
      if (scenario === "busy")
        assert.equal(c.lastFailure.nativeStatus, 0x0201000d);
    } finally {
      await c.close();
    }
  }
});
test("native failures retain unsigned status and cleanup distinguishes failed stream stop/close", async () => {
  const c = createTmsiSaga(options("read-error"));
  await c.ready;
  await c.read();
  await assert.rejects(
    c.read(),
    (e) => e.code === "device" && e.nativeStatus === 0x03001005,
  );
  await c.close();
  for (const scenario of ["stop-error", "close-error"]) {
    const c = createTmsiSaga(options(scenario));
    await c.ready;
    const r = await c.close();
    assert.equal(r.forced, true);
    assert.equal(r.standaloneRecordingStopped, false);
    assert.equal(r.processExited, true);
  }
});
test("explicit probes and raw acquisition reject bad identity or missing library without an SDK install", async () => {
  const c = createTmsiSaga(options("normal", { expectedSerial: 8 }));
  await assert.rejects(c.ready, code("ownership"));
  await c.close();
  const o = runtime(options());
  delete o.bridgePath;
  await assert.rejects(
    inspectTmsiSagaRuntime({
      ...o,
      libraryPath: join(tmpdir(), "health-codec-no-saga-driver.dll"),
    }),
    code("backend-missing"),
  );
  await assert.rejects(
    inspectTmsiSagaRuntime({
      ...o,
      libraryPath: fileURLToPath(
        new URL("./tmsi_saga_fake.py", import.meta.url),
      ),
    }),
    code("ownership"),
  );
});
