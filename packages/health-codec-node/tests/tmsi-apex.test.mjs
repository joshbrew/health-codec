import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createHealthApi } from "health-codec/api";
import {
  createTmsiApex,
  tmsiApexDevice,
  inspectTmsiApexRuntime,
  discoverTmsiApex,
  inspectTmsiApexDevice,
} from "health-codec-node/tmsi/apex";
import { pythonPath } from "./plux-test-runtime.mjs";
const source = {
    targetUserId: "owner",
    connectionId: "apex-c",
    deviceId: "selected",
    transport: "native",
  },
  bridgePath = fileURLToPath(
    new URL("./tmsi_apex_fixture.py", import.meta.url),
  );
const options = (scenario = "normal", extra = {}) => ({
  pythonExecutable: pythonPath,
  libraryPath: join(tmpdir(), scenario + ".dll"),
  librarySha256: "a".repeat(64),
  bridgePath,
  deviceId: 17,
  expectedSerial: 7,
  source,
  sampling: { disableLiveImpedance: true, disableAverageReference: true },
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
          "interface",
        ].includes(k),
      ),
    ),
  code = (c) => (e) => e.code === c;
test("runtime uses native driver version and full selected pack1 declarations", async () => {
  const r = await inspectTmsiApexRuntime(runtime(options()));
  assert.equal(r.profile, "tmsi-apex-python-interface-5.3.0.0-c");
  assert.equal(r.libraryVersion.DllVersion, 0x200);
  assert.equal(r.symbols.length, 20);
  assert.equal(r.structSizes.TMSiImpedanceSample, 6);
  assert.equal(r.vendorPythonImported, false);
});
test("discovery and selected read-only inspection retain full metadata and IDs", async () => {
  const r = await discoverTmsiApex(runtime(options()));
  assert.equal(r.devices[0].SerialNumberDataRecorder, 7);
  assert.equal(r.dongles[0].TMSiDongleID, 19);
  assert.equal(r.deviceTableAtCapacity, false);
  assert.equal(r.close.forced, false);
  const d = await inspectTmsiApexDevice({
    ...runtime(options()),
    deviceId: 17,
    expectedSerial: 7,
  });
  assert.deepEqual(
    d.descriptor.channels.map((c) => c.ChanIdx),
    [8, 3, 12, 15],
  );
  assert.equal(d.descriptor.channels[1].ChanDivider, -1);
  assert.equal(d.descriptor.channels[0].Unitconva, 1.25);
  assert.equal(d.close.samplingStopAcknowledged, false);
});
test("signal keeps all rows including disabled and exact nonfloat words before readiness", async () => {
  const c = createTmsiApex(options());
  try {
    await c.ready;
    const a = await c.read(),
      b = await c.read();
    assert.deepEqual(
      [...new Uint32Array(a.samples.buffer)],
      [
        0x80000000, 0x7fc12345, 0xffffffff, 0xffffffff, 0x3fa00000, 1, 0,
        0x1000001,
      ],
    );
    assert.equal(a.sequence, 0);
    assert.equal(b.sequence, 1);
    assert.equal(typeof a.receivedTimeNs, "bigint");
    assert.equal(await c.read(), null);
    await assert.rejects(c.getImpedance(), code("unsupported"));
  } finally {
    const r = await c.close();
    assert.equal(r.forced, false);
    assert.equal(r.deviceCloseStatus, 0);
    assert.equal(r.processExited, true);
    assert.equal(r.standaloneRecordingStopped, false);
  }
});
test("generic getters select real ChanIdx and isolate profile metadata", async () => {
  const def = tmsiApexDevice({ eeg: [8] }, options()),
    b = createHealthApi({ b: def }).device("b");
  await b.start({});
  try {
    const p = await b.getProfile();
    p.data.profile.descriptor.channels[0].UnitName.fill(99);
    const r = await b.getEeg();
    assert.equal(r.status, "ok");
    assert.equal(r.data.eeg.channels[0].channelIndex, 8);
    assert.equal(r.data.eeg.channels[0].declaredUnit, "V");
    assert.equal(r.data.eeg.channels[0].sampleRateHz, 1000);
    assert.equal(r.raw.words[1][0], 0x7fc12345);
    assert.equal(r.raw.words[3][0], 0xffffffff);
    assert.ok(Object.is(r.data.eeg.channels[0].values[0], -0));
    assert.equal((await b.api.connection().getStatus()).info.SerialNumber, 7);
  } finally {
    await b.disconnect();
  }
});
test("impedance preserves reordered repeated unknown IDs and signed complex values on same cursor", async () => {
  const { sampling, ...o } = options(),
    c = createTmsiApex({ ...o, mode: "impedance" });
  try {
    await c.ready;
    const a = await c.getImpedance();
    assert.deepEqual([...a.records.channelIndices], [3, 8, 65535, 3]);
    assert.deepEqual([...a.records.real], [-32768, -2, 7, 1]);
    assert.deepEqual([...a.records.imaginary], [32767, 3, -9, -1]);
    assert.deepEqual([...a.records.knownMetadata], [1, 1, 0, 1]);
    assert.equal(a.packedRecords.length, 24);
    assert.equal((await c.read()).sequence, 1);
    assert.equal(await c.getImpedance(), null);
  } finally {
    await c.close();
  }
});
test("diagnostics preserve signed power fields civil clock and raw card capacity", async () => {
  const c = createTmsiApex(options());
  try {
    await c.ready;
    assert.equal((await c.getPowerStatus()).BatAverageCurrent, -30);
    assert.equal((await c.getInterfaceStatus()).InterfaceControl, -1);
    assert.equal((await c.getClock()).Month, 0);
    assert.equal((await c.getClock()).Year, 126);
    assert.equal((await c.getCardStatus()).NrOfRecordings, 3);
    assert.equal((await c.getConfiguration()).channels[0].ChanIdx, 8);
    assert.equal("setConfiguration" in c, false);
  } finally {
    await c.close();
  }
});
test("Bluetooth requires matching dongle and paired recorder without pairing or fallback", async () => {
  const c = createTmsiApex(
    options("normal", { interface: 6, dongleId: 19, expectedDongleSerial: 9 }),
  );
  await c.ready;
  await c.close();
  for (const [s, extra] of [
    ["unpaired", {}],
    ["normal", { expectedDongleSerial: 8 }],
  ]) {
    const c = createTmsiApex(
      options(s, {
        interface: 6,
        dongleId: 19,
        expectedDongleSerial: 9,
        ...extra,
      }),
    );
    try {
      await assert.rejects(
        c.ready,
        code(s === "unpaired" ? "unsupported" : "ownership"),
      );
    } finally {
      await c.close();
    }
  }
});
test("one process owner and one raw cursor with bounded queued diagnostics", async () => {
  const c = createTmsiApex(options());
  try {
    await c.ready;
    assert.throws(() => createTmsiApex(options()), code("ownership"));
    await assert.rejects(
      discoverTmsiApex(runtime(options())),
      code("ownership"),
    );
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
    assert.equal(c.stats().pendingOperations, 0);
  } finally {
    await c.close();
  }
});
test("strict setup rejects ambiguous identities flags and paths before opening", async () => {
  for (const extra of [
    { librarySha256: "guess" },
    { libraryPath: "relative.dll" },
    { interface: 6 },
    { mode: "guess" },
    { sampling: { disableLiveImpedance: true } },
    { dongleId: 19 },
  ])
    assert.throws(
      () => createTmsiApex(options("normal", extra)),
      code("input"),
    );
  for (const selection of [{ eeg: [1] }, { eeg: [3] }]) {
    const b = createHealthApi({
      b: tmsiApexDevice(selection, options()),
    }).device("b");
    await assert.rejects(b.start({}));
    await b.disconnect();
  }
});
test("bad native counts first-data tags missing symbols and busy status fail closed", async () => {
  for (const [s, expected] of [
    ["busy", "device"],
    ["metadata-overflow", "capacity"],
    ["wrong-kind", "format"],
    ["count-overflow", "capacity"],
    ["no-data", "deadline"],
    ["missing-symbol", "backend-version"],
  ]) {
    const c = createTmsiApex(options(s));
    try {
      await assert.rejects(c.ready, code(expected));
      if (s === "busy") assert.equal(c.lastFailure.nativeStatus, 0x01010004);
    } finally {
      await c.close();
    }
  }
});
test("read errors and separate stop/close failures keep original unsigned status", async () => {
  const c = createTmsiApex(options("read-error"));
  await c.ready;
  await c.read();
  await assert.rejects(
    c.read(),
    (e) => e.code === "device" && e.nativeStatus === 0x03001009,
  );
  await c.close();
  for (const s of ["stop-error", "close-error"]) {
    const c = createTmsiApex(options(s));
    await c.ready;
    const r = await c.close();
    assert.equal(r.forced, true);
    assert.equal(r.processExited, true);
    assert.equal(r.standaloneRecordingStopped, false);
  }
});
test("bad serial absent library and wrong file fingerprint reject without install", async () => {
  const c = createTmsiApex(options("normal", { expectedSerial: 8 }));
  await assert.rejects(c.ready, code("ownership"));
  await c.close();
  const o = runtime(options());
  delete o.bridgePath;
  await assert.rejects(
    inspectTmsiApexRuntime({
      ...o,
      libraryPath: join(tmpdir(), "health-codec-no-apex-driver.dll"),
    }),
    code("backend-missing"),
  );
  await assert.rejects(
    inspectTmsiApexRuntime({
      ...o,
      libraryPath: fileURLToPath(
        new URL("./tmsi_apex_fake.py", import.meta.url),
      ),
    }),
    code("ownership"),
  );
});
