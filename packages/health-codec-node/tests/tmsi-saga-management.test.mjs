import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { readFileSync } from "node:fs";
import { openTmsiSaga, createTmsiSaga } from "health-codec-node/tmsi/saga";
import { pythonPath } from "./plux-test-runtime.mjs";
const schema = JSON.parse(
  readFileSync(
    new URL("../src/integrations/tmsi/saga/abi.json", import.meta.url),
    "utf8",
  ),
);
const zero = (name) =>
  Object.fromEntries(
    schema.structures[name].fields.map(([k, t]) => [
      k,
      Array.isArray(t)
        ? new Uint8Array(t[1])
        : t in schema.structures
          ? zero(t)
          : 0,
    ]),
  );
export const managementOptions = (scenario = "normal") => ({
  pythonExecutable: pythonPath,
  libraryPath: join(tmpdir(), scenario + ".dll"),
  librarySha256: "a".repeat(64),
  bridgePath: fileURLToPath(new URL("./tmsi_saga_fixture.py", import.meta.url)),
  deviceId: 17,
  expectedSerial: 7,
  expectedDockSerial: 9,
  timeoutMs: 3000,
  closeTimeoutMs: 2000,
});
const configuration = () => ({
  configuration: {
    ...zero("TMSiDevSetConfig"),
    DRSerialNumber: 7,
    NrOfChannels: 5,
    SetBaseSampleRateHz: 4096,
    PinKey: Uint8Array.of(255, 0, 1, 2),
  },
  channels: Array.from({ length: 5 }, (_, ChanNr) => ({
    ...zero("TMSiDevSetChCfg"),
    ChanNr,
    ChanDivider: 0,
  })),
});
const download = () => ({
  maxSampleSets: 4,
  layoutProvenance: "host-declared-recording-layout",
  channelIndices: [0, 1, 2, 3],
  fileId: 65535,
});
const code = (c) => (e) => e.code === c;
test("idle session pins identity binds optional tools and never starts acquisition", async () => {
  const c = openTmsiSaga(managementOptions());
  try {
    const r = await c.ready;
    assert.equal(r.runtime.symbols.length, 17);
    assert.equal((await c.getStatus()).status.DRSerialNr, 7);
    assert.equal(r.descriptor.channels.length, 5);
    assert.equal(c.runtime().structSizes.TMSiDevRecList, 66);
    assert.equal("getEeg" in c, false);
    assert.throws(() => openTmsiSaga(managementOptions()), code("ownership"));
  } finally {
    const r = await c.close();
    assert.equal(r.forced, false);
    assert.equal(r.samplingStopAcknowledged, false);
    assert.equal(r.standaloneRecordingStopped, false);
  }
});
test("full configuration write preserves explicit fields and original PIN bytes with fresh readback only on request", async () => {
  const c = openTmsiSaga(managementOptions());
  try {
    await c.ready;
    const input = configuration(),
      pending = c.setConfiguration(input);
    input.configuration.PinKey.fill(9);
    const r = await pending;
    assert.equal(r.nativeStatus, 0);
    assert.deepEqual([...r.requested.configuration.PinKey], [255, 0, 1, 2]);
    assert.equal(r.requested.configuration.StoreAsDefault, 0);
    assert.equal(r.requested.configuration.PerformFactoryReset, 0);
    assert.equal(
      (await c.getConfiguration()).configuration.BaseSampleRateHz,
      4096,
    );
  } finally {
    await c.close();
  }
});
test("nested scheduled configuration clock and diagnostic fields retain widths and civil values", async () => {
  const c = openTmsiSaga(managementOptions());
  try {
    await c.ready;
    const r = await c.getRecordingConfiguration();
    assert.equal(r.StartTime.Year, 126);
    assert.equal(r.PatientID[0], 255);
    assert.equal(r.IntervalDays, -1);
    assert.equal(
      (await c.setRecordingConfiguration(r)).requested.StartTime.Month,
      0,
    );
    const clock = { ...zero("TMSiTime"), Year: 126, Month: 0 };
    assert.deepEqual((await c.setClock(clock)).requested, clock);
    assert.equal((await c.getFullStatus()).batteries[0].BatAverageCurrent, -30);
    assert.equal((await c.getSensors())[0].SensorMetaData.length, 128);
  } finally {
    await c.close();
  }
});
test("list and metadata inspection keep unsigned selection signed native ID and original patient bytes", async () => {
  const c = openTmsiSaga(managementOptions());
  try {
    await c.ready;
    const list = await c.getRecordings(1);
    assert.equal(list.recordings[0].RecFileID, 65535);
    assert.equal(list.recordings[0].StartTime.Month, 0);
    assert.equal(list.atCapacity, true);
    const r = await c.inspectRecording(65535);
    assert.equal(r.metadata.RecFileID, -1);
    assert.equal(r.metadata.NoOfSamples, 4);
    assert.equal(r.metadata.PatientID[0], 111);
    assert.equal(r.impedanceCapacity, 3);
    assert.equal(r.impedanceBuffer[0].Impedance, 1.25);
    assert.equal(r.transferStop.nativeStatus, 0);
    assert.equal(await c.getRecordingTransferStatus(), null);
  } finally {
    await c.close();
  }
});
test("stored download has host-declared layout exact raw words bounded cursor and explicit stop", async () => {
  const c = openTmsiSaga(managementOptions());
  try {
    await c.ready;
    const r = await c.startRecordingDownload(download());
    assert.equal(r.layout.batchSamples, 128);
    const a = c.readRecording();
    await assert.rejects(c.readRecording(), code("busy"));
    const chunk = await a;
    assert.equal(chunk.dataType, 3);
    assert.deepEqual(
      [...new Uint32Array(chunk.samples.buffer)],
      [
        0x80000000, 0x7fc12345, 0x800000ff, 0xffffffff, 0x3fa00000, 1, 0,
        0x1000001,
      ],
    );
    assert.equal(chunk.layoutProvenance, "host-declared-recording-layout");
    assert.equal((await c.readRecording()).sequence, 1);
    assert.equal(await c.readRecording(), null);
    assert.equal((await c.getRecordingTransferStatus()).deliveredSampleSets, 4);
    assert.equal((await c.stopRecordingDownload()).nativeStatus, 0);
    assert.equal((await c.stopRecordingDownload()).nativeStatus, null);
    assert.equal(c.closed, false);
  } finally {
    await c.close();
  }
});
test("malformed serial arrays fixed widths names and layout are rejected before native writes", async () => {
  const c = openTmsiSaga(managementOptions());
  try {
    await c.ready;
    const p = configuration();
    p.configuration.DRSerialNumber = 8;
    assert.throws(() => c.setConfiguration(p), code("ownership"));
    p.configuration.DRSerialNumber = 7;
    p.channels[1].ChanNr = 0;
    assert.throws(() => c.setConfiguration(p));
    assert.throws(() => c.setClock({ ...zero("TMSiTime"), Year: 32768 }));
    assert.throws(() =>
      c.startRecordingDownload({ ...download(), channelIndices: [0, 0] }),
    );
    let called = 0;
    const ids = [0, 1];
    Object.defineProperty(ids, "0", {
      enumerable: true,
      get() {
        called++;
        return 0;
      },
    });
    assert.throws(() =>
      c.startRecordingDownload({ ...download(), channelIndices: ids }),
    );
    assert.equal(called, 0);
    assert.equal(c.closed, false);
  } finally {
    await c.close();
  }
});
test("native settings are refused during transfer and failed response closes only owned source", async () => {
  const c = openTmsiSaga(managementOptions());
  await c.ready;
  await c.startRecordingDownload(download());
  await assert.rejects(c.setClock(zero("TMSiTime")), code("busy"));
  const r = await c.close();
  assert.equal(r.recordingTransferStopped, true);
  assert.equal(r.processExited, true);
});
test("native write count and stored-type faults retain errors with bounded cleanup", async () => {
  for (const [s, method, args, expected] of [
    ["write-error", "setClock", zero("TMSiTime"), "device"],
    ["storage-overflow", "getRecordings", 1, "capacity"],
    ["stored-wrong-kind", "download", null, "format"],
    ["control-missing", "ready", null, "backend-version"],
  ]) {
    const c = openTmsiSaga(managementOptions(s));
    try {
      if (method === "ready") {
        await assert.rejects(c.ready, code(expected));
        continue;
      }
      await c.ready;
      if (method === "download") {
        await c.startRecordingDownload(download());
        await assert.rejects(c.readRecording(), code(expected));
      } else await assert.rejects(c[method](args), code(expected));
    } finally {
      await c.close();
    }
  }
});
test("failed transfer stop is distinct from interface close and never claims card-recording stop", async () => {
  const c = openTmsiSaga(managementOptions("transfer-stop-error"));
  await c.ready;
  await c.startRecordingDownload(download());
  await assert.rejects(
    c.stopRecordingDownload(),
    (e) => e.nativeStatus === 0x03001005,
  );
  const r = await c.close();
  assert.equal(r.forced, true);
  assert.equal(r.recordingTransferStopStatus, 0x03001005);
  assert.equal(r.deviceCloseStatus, 0);
  assert.equal(r.standaloneRecordingStopped, false);
});
test("base acquisition does not require control-only exports and queue remains bounded", async () => {
  const o = managementOptions("control-missing"),
    c = createTmsiSaga({
      ...o,
      source: {
        targetUserId: "owner",
        connectionId: "saga",
        deviceId: "board",
        transport: "native",
      },
      sampling: {
        disableAutoswitch: true,
        disableRepairLogging: true,
        disableAverageReference: true,
      },
    });
  await c.ready;
  await c.close();
  const m = openTmsiSaga(managementOptions());
  try {
    await m.ready;
    const requests = await Promise.allSettled(
      Array.from({ length: 32 }, () => m.getRecordingConfiguration()),
    );
    assert.equal(
      requests.filter(
        (r) => r.status === "rejected" && r.reason.code === "busy",
      ).length,
      16,
    );
    assert.equal(m.stats().pendingOperations, 0);
  } finally {
    await m.close();
  }
});
