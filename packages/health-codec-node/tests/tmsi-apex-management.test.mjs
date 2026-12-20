import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  openTmsiApex,
  pairTmsiApex,
  createTmsiApex,
} from "health-codec-node/tmsi/apex";
import { pythonPath } from "./plux-test-runtime.mjs";
const options = (scenario = "normal", extra = {}) => ({
  pythonExecutable: pythonPath,
  libraryPath: join(tmpdir(), scenario + ".dll"),
  librarySha256: "a".repeat(64),
  bridgePath: fileURLToPath(new URL("./tmsi_apex_fixture.py", import.meta.url)),
  deviceId: 17,
  expectedSerial: 7,
  timeoutMs: 3000,
  closeTimeoutMs: 2000,
  ...extra,
});
const download = () => ({
  numberOfSamples: 4,
  fileId: 65535,
  startCounter: 0xfffffffe,
});
const clock = {
    Seconds: 59,
    Minutes: 58,
    Hours: 23,
    DayOfMonth: 31,
    Month: 0,
    Year: 126,
    WeekDay: 6,
    YearDay: 30,
  },
  code = (c) => (e) => e.code === c;
test("idle APEX owner has concrete diagnostics and optional38-export surface without live sampling", async () => {
  const c = openTmsiApex(options());
  try {
    const r = await c.ready;
    assert.equal(r.runtime.symbols.length, 38);
    assert.equal(Object.keys(r.runtime.structSizes).length, 27);
    assert.equal(r.descriptor.info.SerialNumber, 7);
    assert.equal((await c.getStatus()).info.SerialNumber, 7);
    assert.equal((await c.getPowerStatus()).BatAverageCurrent, -30);
    assert.equal((await c.getInterfaceStatus(6)).InterfaceControl, -1);
    assert.equal("getEeg" in c, false);
    assert.throws(() => openTmsiApex(options()), code("ownership"));
  } finally {
    const r = await c.close();
    assert.equal(r.forced, false);
    assert.equal(r.samplingStopAcknowledged, false);
    assert.equal(r.standaloneRecordingStopped, false);
  }
});
test("explicit pre-open pairing uses exact observed IDs and serials with one ACK", async () => {
  const o = options("unpaired", {
      interface: 6,
      dongleId: 19,
      expectedDongleSerial: 9,
    }),
    r = await pairTmsiApex(o);
  assert.equal(r.nativeStatus, 0);
  assert.equal(r.device.PairingStatus, 2);
  assert.equal(r.runtime.symbols.length, 21);
  assert.equal(r.close.forced, false);
  await assert.rejects(
    pairTmsiApex({ ...o, expectedDongleSerial: 8 }),
    code("ownership"),
  );
  await assert.rejects(pairTmsiApex(options()), code("input"));
  await assert.rejects(
    pairTmsiApex({
      ...o,
      bridgePath: fileURLToPath(
        new URL("./tmsi_saga_fixture.py", import.meta.url),
      ),
    }),
    code("input"),
  );
  await assert.rejects(
    pairTmsiApex(
      options("pair-error", {
        interface: 6,
        dongleId: 19,
        expectedDongleSerial: 9,
      }),
    ),
    (e) => e.nativeStatus === 0x03001004,
  );
});
test("complete sampling clock and nested schedules retain native requested values", async () => {
  const c = openTmsiApex(options());
  try {
    await c.ready;
    const d = await c.getConfiguration(),
      r = await c.setConfiguration({
        ...d.configuration,
        BaseSampleRate: 1024,
      });
    assert.equal(r.requested.BaseSampleRate, 1024);
    assert.equal((await c.getConfiguration()).header.BaseFS, 1024);
    assert.deepEqual((await c.setClock(clock)).requested, clock);
    const schedule = await c.getRecordingConfiguration();
    assert.equal(schedule.StartTime.Year, 126);
    assert.equal(
      (await c.setRecordingConfiguration(schedule)).requested.StartTime.Month,
      0,
    );
    assert.equal(schedule.UserString1[0], 111);
  } finally {
    await c.close();
  }
});
test("names references and interfaces preserve native IDs states and exact bytes", async () => {
  const c = openTmsiApex(options());
  try {
    await c.ready;
    const names = await c.getChannelConfiguration();
    assert.equal(names.returnedCount, 4);
    assert.equal(names.names[0].ChanIdx, 8);
    const bytes = Uint8Array.of(255, 0, 1, 2, 3, 4, 5, 6, 7, 8),
      p = c.setChannelConfiguration([{ ChanIdx: 8, AltChanName: bytes }]);
    bytes.fill(9);
    assert.equal((await p).requested[0].AltChanName[0], 255);
    assert.equal((await c.getReferenceConfiguration())[1].ChanRefStatus, -1);
    assert.equal(
      (await c.setReferenceConfiguration([{ ChanIdx: 8, ChanRefStatus: -1 }]))
        .requested[0].ChanRefStatus,
      -1,
    );
    assert.equal(
      (await c.setInterfaceConfiguration({ interface: 6, control: 0 }))
        .requested.interface,
      6,
    );
    assert.equal((await c.resetCard()).nativeStatus, 0);
    assert.equal((await c.resetToFactoryDefaults()).nativeStatus, 0);
  } finally {
    await c.close();
  }
});
test("passive card inspection returns recorded layout counters units and foreign impedance IDs", async () => {
  const c = openTmsiApex(options());
  try {
    await c.ready;
    const list = await c.getRecordings(1);
    assert.equal(list.recordings[0].RecFileID, 65535);
    assert.equal(list.atCapacity, true);
    const r = await c.inspectRecording(65535);
    assert.deepEqual(
      r.channels.map((c) => c.ChanIdx),
      [51, 52, 99],
    );
    assert.equal(r.channels[0].ChanDivider, -1);
    assert.equal(r.header.Interface, 6);
    assert.equal(r.header.BaseFS, 1024);
    assert.equal(r.details.NumberOfSamples, 4294967295);
    assert.equal(r.details.StartTime.Year, 126);
    assert.equal(r.impedanceReports[0].ImpedanceRe, -32768);
    assert.equal(r.impedanceReports[1].ChanIdx, 65535);
    assert.equal(r.impedanceMetadata.ImpedanceImUnit[0], 110);
    assert.equal(await c.getRecordingTransferStatus(), null);
  } finally {
    await c.close();
  }
});
test("stored download uses native file row order preserves exact words and limits one cursor", async () => {
  const c = openTmsiApex(options());
  try {
    await c.ready;
    const start = await c.startRecordingDownload(download());
    assert.equal(start.request.StartCounter, 0xfffffffe);
    start.descriptor.channels[0].ChanIdx = 0;
    const pending = c.readRecording();
    await assert.rejects(c.readRecording(), code("busy"));
    const a = await pending;
    assert.equal(a.layoutProvenance, "native-file-metadata");
    assert.deepEqual(a.channelIndices, [51, 52, 99]);
    assert.deepEqual(
      [...new Uint32Array(a.samples.buffer)],
      [0x80000000, 0xffffffff, 0x1000001, 0x7fc12345, 0, 1],
    );
    assert.equal(a.dataType, 3);
    assert.equal(typeof a.receivedTimeNs, "bigint");
    assert.equal((await c.readRecording()).sequence, 1);
    assert.equal(await c.readRecording(), null);
    assert.equal((await c.getRecordingTransferStatus()).deliveredSampleSets, 4);
    assert.equal((await c.stopRecordingDownload()).nativeStatus, 0);
    assert.equal((await c.stopRecordingDownload()).nativeStatus, null);
  } finally {
    await c.close();
  }
});
test("driver-global events retain foreign identity and both documented empty statuses", async () => {
  const c = openTmsiApex(options());
  try {
    await c.ready;
    assert.equal((await c.getEventCount()).count, 1);
    const e = await c.getEvent();
    assert.equal(e.scope, "driver-global");
    assert.equal(e.event.TMSiDeviceID, 99);
    assert.equal(e.event.TMSiDongleID, 77);
    assert.equal((await c.getEvent()).nativeStatus, 0x03001012);
    assert.equal((await c.resetEvents()).scope, "driver-global");
  } finally {
    await c.close();
  }
  const b = openTmsiApex(options("event-buffer-code"));
  try {
    await b.ready;
    const e = await b.getEvent();
    assert.equal(e.nativeStatus, 0x03001009);
    assert.equal(e.event, null);
    assert.equal(b.closed, false);
  } finally {
    await b.close();
  }
});
test("invalid native widths arrays counters and partial settings fail before a request", async () => {
  const c = openTmsiApex(options());
  try {
    await c.ready;
    assert.throws(() =>
      c.setConfiguration({ BaseSampleRate: 1024, LiveImpedance: 0 }),
    );
    assert.throws(() => c.setClock({ ...clock, Year: 32768 }));
    assert.throws(() =>
      c.setChannelConfiguration([
        { ChanIdx: 8, AltChanName: new Uint8Array(9) },
      ]),
    );
    assert.throws(() =>
      c.setReferenceConfiguration([{ ChanIdx: 8, ChanRefStatus: 2 }]),
    );
    assert.throws(() =>
      c.startRecordingDownload({ ...download(), numberOfSamples: 4294967296 }),
    );
    assert.throws(() =>
      c.startRecordingDownload({ ...download(), channelIndices: [0, 1] }),
    );
    let invoked = 0;
    const arr = [{ ChanIdx: 8, ChanRefStatus: 1 }];
    Object.defineProperty(arr, "0", {
      enumerable: true,
      get() {
        invoked++;
        return null;
      },
    });
    assert.throws(() => c.setReferenceConfiguration(arr));
    assert.equal(invoked, 0);
    assert.equal(c.closed, false);
  } finally {
    await c.close();
  }
});
test("native count layout and identity faults fail before download starts", async () => {
  for (const [s, expected] of [
    ["file-header-overflow", "capacity"],
    ["file-metadata-overflow", "capacity"],
    ["file-header-mismatch", "format"],
    ["file-wrong-id", "ownership"],
  ]) {
    const c = openTmsiApex(options(s));
    try {
      await c.ready;
      await assert.rejects(
        c.startRecordingDownload(download()),
        code(expected),
      );
    } finally {
      await c.close();
    }
  }
});
test("bad stored tags counts writes and native list counts preserve exact failures", async () => {
  for (const [s, expected] of [
    ["stored-wrong-kind", "format"],
    ["stored-count-overflow", "capacity"],
  ]) {
    const c = openTmsiApex(options(s));
    try {
      await c.ready;
      await c.startRecordingDownload(download());
      await assert.rejects(c.readRecording(), code(expected));
    } finally {
      await c.close();
    }
  }
  for (const [s, method, args, expected] of [
    ["storage-overflow", "getRecordings", 1, "capacity"],
    ["write-error", "setClock", clock, "device"],
    ["names-overflow", "getChannelConfiguration", undefined, "capacity"],
  ]) {
    const c = openTmsiApex(options(s));
    try {
      await c.ready;
      await assert.rejects(c[method](args), code(expected));
    } finally {
      await c.close();
    }
  }
});
test("busy state cleanup and failed matching stop preserve separate outcomes", async () => {
  const c = openTmsiApex(options());
  await c.ready;
  await c.startRecordingDownload(download());
  await assert.rejects(c.resetCard(), code("busy"));
  assert.equal((await c.close()).recordingTransferStopped, true);
  const b = openTmsiApex(options("transfer-stop-error"));
  await b.ready;
  await b.startRecordingDownload(download());
  await assert.rejects(
    b.stopRecordingDownload(),
    (e) => e.nativeStatus === 0x03001005,
  );
  const r = await b.close();
  assert.equal(r.forced, true);
  assert.equal(r.deviceCloseStatus, 0);
  assert.equal(r.recordingTransferStopStatus, 0x03001005);
  assert.equal(r.standaloneRecordingStopped, false);
});
test("control-only exports remain optional for acquisition and idle queue is bounded", async () => {
  const o = options("control-missing"),
    c = createTmsiApex({
      ...o,
      source: {
        targetUserId: "owner",
        connectionId: "apex",
        deviceId: "board",
        transport: "native",
      },
      sampling: { disableLiveImpedance: true, disableAverageReference: true },
    });
  await c.ready;
  await c.close();
  const missing = openTmsiApex(o);
  await assert.rejects(missing.ready, code("backend-version"));
  await missing.close();
  const b = openTmsiApex(options());
  try {
    await b.ready;
    const results = await Promise.allSettled(
      Array.from({ length: 32 }, () => b.getRecordingConfiguration()),
    );
    assert.equal(
      results.filter((r) => r.status === "rejected" && r.reason.code === "busy")
        .length,
      16,
    );
    assert.equal(b.stats().pendingOperations, 0);
  } finally {
    await b.close();
  }
});
