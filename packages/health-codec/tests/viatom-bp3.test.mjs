import test from "node:test";
import assert from "node:assert/strict";
import * as bp from "../dist/local/viatom/bp3.js";
import * as all from "../dist/local/viatom.js";
import * as w from "../dist/local/viatom/bp2w.js";
import { createHealthApi } from "../dist/api/index.js";
import { bp2Gatt } from "./fixtures/viatom-bp2-native.mjs";
import {
  bp3Profile,
  bp3StoredPolicy,
  bp3Context,
  bp3Payload,
  bp3Index,
  bp3EcgFile,
  bp3PressureFile,
  bp3Peer,
} from "./fixtures/viatom-bp3.mjs";
const handle = (d) => createHealthApi({ d }).device("d"),
  index = (kind, b = bp3Index(kind), o = {}) =>
    bp.decodeViatomBp3Index(b, { ...bp3StoredPolicy, kind, ...o }),
  stored = (kind, version = 7) => ({
    ...bp3StoredPolicy,
    expectedVersion: version,
    expectedType: kind === "ecg" ? 2 : 3,
    kind,
    context: { ...bp3Context },
  });
test("BP3 isolated/aggregate entries share error,lease-facing factory and canonical GATT without SDK", () => {
  assert.strictEqual(bp.ViatomError, all.ViatomError);
  assert.strictEqual(bp.createViatomBp3, all.createViatomBp3);
  assert.strictEqual(bp.viatomBp3Gatt, w.viatomBp2wGatt);
});
test("BP3 ECG/combined branches document125Hz,retain all signed words and expose combined BP,pulse,HR,flags", () => {
  for (const type of [0, 1, 2, 3, 4, 254]) {
    const b = bp3Payload(type),
      r = bp.decodeViatomBp3Live(b, {
        ...bp3Profile,
        calibration: "sdk-0.003098",
      });
    assert.equal(r.profile, bp3Profile.profile);
    assert.equal(
      r.wave.documentedSampleRateHz,
      [2, 3, 4].includes(type) ? 125 : null,
    );
    assert.equal(r.wave.values.at(-1), 32767);
    assert.equal(r.wave.sdkZeroMarker.at(-1), 1);
    assert.deepEqual(r.raw, b);
    if ([2, 3, 4].includes(type))
      assert.equal(r.wave.millivolts.at(-1), 32767 * 0.003098);
    if (type === 4) {
      assert.equal(r.parameter.kind, "bp-ecg-measuring");
      assert.equal(r.parameter.pressureRaw, 65535);
      assert.equal(r.parameter.sdkPressure, 0);
      assert.equal(r.parameter.pulseRate, 255);
      assert.equal(r.parameter.heartRate, 300);
      assert.equal(r.parameter.durationRaw, 0xffffffff);
      assert.equal(r.parameter.sdkDuration, -1);
      assert.equal(r.parameter.unknownFlags, 0x80000000);
      assert.equal(r.parameter.poorSignal, true);
      assert.equal(r.parameter.leadOff, true);
      assert.equal(r.parameter.deflate, true);
    }
  }
  assert.throws(() =>
    bp.decodeViatomBp3Live(bp3Payload(), { profile: "bp2w-sdk139-rt" }),
  );
});
test("combined signed pressure view matches all65536 source words without losing unsigned source counts", () => {
  const b = bp3Payload(),
    d = new DataView(b.buffer);
  for (let n = 0; n < 65536; n++) {
    d.setUint16(11, n, true);
    const p = bp.decodeViatomBp3Live(b, bp3Profile).parameter;
    assert.equal(p.pressureRaw, n);
    assert.equal(
      p.sdkPressure,
      Math.trunc((n < 32768 ? n : n - 65536) / 100) || 0,
    );
  }
});
test("38-byte BP index retains duration,pulse offset,level and exact wave flag independently of37-byte LP layout", () => {
  const b = bp3Index(),
    r = index("blood-pressure", b);
  assert.equal(r.records.length, 3);
  const a = r.records[0];
  assert.equal(a.raw.length, 38);
  assert.equal(a.uid, 0xfedcba98);
  assert.equal(a.timeRawSeconds, 0xf1234567);
  assert.equal(a.levelRaw, 127);
  assert.equal(a.durationRaw, 65535);
  assert.equal(a.pulseOffsetRaw, 0xfedcba98);
  assert.equal(a.hasWave, true);
  assert.equal(r.records[1].hasWave, false);
  assert.equal(r.records[1].waveFlagCodeRaw, 255);
  assert.equal(a.systolicRaw, 300);
  assert.equal("code21Raw" in a, false);
  b.fill(0);
  assert.equal(a.raw[37], 1);
});
test("46-byte ECG index retains AI analysis/native UTF8 code/offset and shared diagnostic sentinels", () => {
  const r = index("ecg").records[0];
  assert.equal(r.raw.length, 46);
  assert.equal(r.aiAnalysisRaw, 255);
  assert.equal(r.aiAnalysisCode, "AI-1234567");
  assert.equal(r.offsetRaw, 0xfedcba98);
  assert.equal(r.measureModeRaw, 254);
  assert.equal(r.diagnosis.status, "lead-off");
  assert.equal(r.diagnosis.fastHeartRate, false);
  assert.equal(r.heartRate, 300);
  assert.equal(r.sdkRecordingSeconds, -1);
  assert.equal("fileName" in r, false);
  const b = bp3Index("ecg", [1]);
  b[37] = 255;
  assert.equal(index("ecg", b).records[0].aiAnalysisCode, null);
});
test("shared variable user codec preserves AID/UID,names,birthday,SDK scaling and opaque icon without account coercion", () => {
  const r = index("users").records[0];
  assert.equal(r.uid, 0xfedcba98);
  assert.equal(r.aid, 0x89abcdef);
  assert.equal(r.firstName, " Zoë_");
  assert.equal(r.birthday, "2024-02-29");
  assert.equal(r.heightSdkScaled, 175.2);
  assert.equal(r.iconRaw[0], 0xa5);
});
test("every truncated fixed-index tail,nonadvancing user length,pin/capacity mismatch rejects before partial rows escape", () => {
  for (const kind of ["blood-pressure", "ecg"]) {
    const b = bp3Index(kind, [1]);
    for (let n = 11; n < b.length; n++)
      assert.throws(() => index(kind, b.slice(0, n)));
    assert.equal(index(kind, b.slice(0, 10)).records.length, 0);
  }
  for (const kind of ["users", "blood-pressure", "ecg"]) {
    assert.throws(() => index(kind, undefined, { maxRecords: 2 }));
    assert.throws(() => index(kind, undefined, { maxBytes: 10 }));
    assert.throws(() => index(kind, undefined, { expectedVersion: 0 }));
    assert.throws(() => index(kind, undefined, { expectedType: 0 }));
  }
  const b = bp3Index("users", [1]);
  new DataView(b.buffer).setUint16(10, 0, true);
  assert.throws(() => index("users", b));
});
test("ECG10 file preserves125Hz source words,SDK scale,raw time and explicit caller association with no invented UID/HR", () => {
  const b = bp3EcgFile(),
    o = stored("ecg"),
    r = bp.openViatomBp3Recording(b, { ...o, calibration: "sdk-0.003098" });
  b.fill(0);
  o.context.uid = 123;
  const m = r.metadata();
  assert.equal(m.header.length, 10);
  assert.equal(m.context.uid, 0xfedcba98);
  assert.equal(m.timeRawSeconds, 0xf1234567);
  assert.equal(m.association, "caller-index-context-time-matched");
  assert.equal(m.config, null);
  assert.equal("summary" in m, false);
  const a = r.readBlock(2),
    c = r.readBlock(4096);
  assert.deepEqual(
    [...a.data.values, ...c.data.values],
    [-32768, -1, 0, 1, 32767],
  );
  assert.equal(c.data.sampleRateHz, 125);
  assert.equal(c.data.millivolts.at(-1), 32767 * 0.003098);
  assert.equal(c.done, true);
  assert.equal(r.readBlock().count, 0);
  r.close();
  assert.throws(() => r.metadata());
});
test("recording headers have no UID;time mismatches reject and caller UID association stays visibly explicit", () => {
  for (const kind of ["ecg", "pressure"]) {
    const b = kind === "ecg" ? bp3EcgFile() : bp3PressureFile(),
      o = stored(kind, kind === "ecg" ? 7 : 3);
    assert.throws(() =>
      bp.openViatomBp3Recording(b, {
        ...o,
        context: { uid: 1, timeRawSeconds: 0 },
      }),
    );
    const m = bp
      .openViatomBp3Recording(b, { ...o, context: { ...bp3Context, uid: 1 } })
      .metadata();
    assert.equal(m.context.uid, 1);
    assert.equal(m.association, "caller-index-context-time-matched");
  }
});
test("pressure138 v3 supports native1/2/3/4-byte unsigned words with separate SDK signed32 view,all header fields retained", () => {
  for (const width of [1, 2, 3, 4]) {
    const b = bp3PressureFile({ width }),
      r = bp.openViatomBp3Recording(b, stored("pressure", 3)),
      m = r.metadata();
    assert.equal(m.header.length, 138);
    assert.equal(m.config.layout, "sdk139-wide-v3");
    assert.equal(m.config.wordBytes, width);
    assert.equal(m.config.configSizeRaw, 123);
    assert.equal(m.config.sampleRateRaw, 321);
    assert.equal(m.config.sampleSizeRaw, 0xffffffff);
    assert.equal(m.config.leadSizeRaw, 3);
    assert.deepEqual(m.config.leadConfig, [1, 2, 3, 4]);
    assert.deepEqual(m.config.waveConfig, [11, 22, 33, 44]);
    assert.equal(m.config.serial, "SYNTHETIC");
    assert.equal(m.config.baselineRaw, 0x80000000);
    assert.equal(m.config.sampleOrganization, "flat-native-words");
    const a = r.readBlock(2),
      c = r.readBlock(2);
    assert.deepEqual(
      [...a.data.values, ...c.data.values],
      [0, 2 ** (width * 8 - 1), 2 ** (width * 8) - 1],
    );
    assert.equal(c.done, true);
    if (width === 4) {
      assert.deepEqual(
        [...a.data.sdkSignedValues, ...c.data.sdkSignedValues],
        [0, -2147483648, -1],
      );
    } else assert.equal(c.data.sdkSignedValues, null);
  }
});
test("legacy pressure header uses reviewed u16 offsets while retaining138-byte header and flat organization", () => {
  const r = bp.openViatomBp3Recording(
      bp3PressureFile({ version: 2, width: 2 }),
      stored("pressure", 2),
    ),
    m = r.metadata();
  assert.equal(m.config.layout, "sdk139-u16");
  assert.equal(m.config.wordBytes, 2);
  assert.equal(m.config.accuracyRaw, 65535);
  assert.equal(m.config.maxValueRaw, 60000);
  assert.equal(m.config.baselineRaw, 50000);
  assert.equal(m.config.deviceTypeRaw, 255);
  assert.equal(m.config.serial, "SYNTHETIC");
  assert.deepEqual([...r.readBlock().data.values], [0, 32768, 65535]);
});
test("stored header/version/type/byte/sample limits and word alignment reject malformed or over-budget files", () => {
  for (const kind of ["ecg", "pressure"]) {
    const b = kind === "ecg" ? bp3EcgFile() : bp3PressureFile(),
      o = stored(kind, kind === "ecg" ? 7 : 3);
    for (const change of [
      { expectedVersion: 0 },
      { expectedType: 255 },
      { maxBytes: 10 },
      { maxSamples: 1 },
      { context: null },
    ])
      assert.throws(() => bp.openViatomBp3Recording(b, { ...o, ...change }));
    assert.throws(() => bp.openViatomBp3Recording(b.slice(0, -1), o));
    assert.throws(() =>
      bp.openViatomBp3Recording(
        new Uint8Array(new SharedArrayBuffer(b.length)),
        o,
      ),
    );
    const r = bp.openViatomBp3Recording(b, o);
    for (const n of [0, -1, 4097, NaN, 1.5])
      assert.throws(() => r.readBlock(n));
  }
  assert.throws(() =>
    bp.openViatomBp3Recording(bp3PressureFile(), {
      ...stored("pressure", 3),
      calibration: "sdk-0.003098",
    }),
  );
});
test("all eleven explicitly grouped SDK model labels select the baseline while wrong model/profile/pins reject", async () => {
  for (const model of [
    "BP3A",
    "BP3B",
    "BP3C",
    "BP3D",
    "BP3E",
    "BP3F",
    "BP3G",
    "BP3H",
    "BP3K",
    "BP3L",
    "BP3Z",
  ]) {
    const p = bp3Peer(),
      c = bp.createViatomBp3({ ...p.options, model });
    await c.ready;
    assert.equal(c.metadata().model, model);
    assert.equal(c.metadata().info.family, "bp3");
    assert.equal(c.metadata().documentedLiveEcgRateHz, 125);
    await c.close();
  }
  const p = bp3Peer();
  assert.throws(() => bp.createViatomBp3({ ...p.options, model: "BP2W" }));
  assert.throws(() =>
    bp.createViatomBp3({ ...p.options, profile: "bp2w-sdk139-rt" }),
  );
  for (const field of ["serial", "branch", "firmware", "deviceType"]) {
    const p = bp3Peer(),
      pins = {
        ...p.options.expectedInfo,
        [field]:
          field === "serial"
            ? "OTHER"
            : field === "branch"
              ? "OTHER001"
              : field === "firmware"
                ? [9, 9, 9, 9]
                : 65535,
      },
      c = bp.createViatomBp3({ ...p.options, expectedInfo: pins });
    await assert.rejects(c.ready);
    await c.close();
    assert.equal(p.state.closeCalls, 1);
  }
});
test("native setup requests INFO only,explicit status/config/battery/demand retain frame/source and no automatic time/control writes", async () => {
  const p = bp3Peer(),
    c = bp.createViatomBp3(p.options);
  await c.ready;
  assert.deepEqual(p.requests, [225]);
  const r = await c.read();
  assert.equal(r.frame.family, "bp3");
  assert.equal(r.data.parameter.kind, "bp-ecg-measuring");
  assert.equal((await c.getStatus()).kind, "bp3-status");
  assert.equal((await c.getConfig()).data.volumeRaw, 26);
  assert.equal((await c.getBattery()).data.percent, 85);
  assert.deepEqual(p.requests, [225, 8, 6, 0, 228]);
  assert.equal((await c.close()).nativeAcquisitionStopped, false);
});
test("three known BP3 indexes use exact user.list/bp.list/ecg.list F2/F3/F4 files and retain all native users", async () => {
  const p = bp3Peer({
      files: {
        "user.list": bp3Index("users"),
        "bp.list": bp3Index(),
        "ecg.list": bp3Index("ecg"),
      },
    }),
    c = bp.createViatomBp3(p.options);
  await c.ready;
  for (const kind of ["users", "blood-pressure", "ecg"]) {
    const r = await c.readIndex({ ...bp3StoredPolicy, kind });
    assert.equal(r.data.records.length, 3);
    assert.equal(r.download.family, "bp3");
    assert.equal(r.download.end.command, 244);
  }
  assert.deepEqual(p.names, ["user.list", "bp.list", "ecg.list"]);
  assert.equal(p.requests.includes(241), false);
  assert.equal(p.ends, 3);
  assert.equal((await c.close()).fileReadClosed, true);
});
test("same native link cannot be stolen across BP3/BP2W isolated entries", async () => {
  const p = bp3Peer(),
    a = bp.createViatomBp3(p.options);
  await a.ready;
  const b = w.createViatomBp2w({ ...p.options, profile: "bp2w-sdk139-rt" });
  await assert.rejects(b.ready);
  await b.close();
  assert.equal(p.state.closeCalls, 0);
  assert.equal(a.closed, false);
  await a.close();
});
test("structural browser/Capacitor-compatible selected device uses shared GATT without scanning", async () => {
  const p = bp2Gatt(bp.viatomBp3Gatt),
    c = bp.createViatomBp3({ ...p.options, ...bp3Profile, model: "BP3B" });
  await c.ready;
  assert.equal((await c.read()).data.profile, bp3Profile.profile);
  assert.equal((await c.close()).linkClosed, true);
  assert.equal(p.device.gatt.connected, false);
});
test("typed common combined ECG/pressure/HR/profile and native tools share one exclusive demand cursor", async () => {
  const p = bp3Peer(),
    d = handle(
      bp.viatomBp3Device(
        {
          ecg: true,
          pressure: true,
          heartRate: true,
          events: true,
          profile: true,
        },
        p.options,
      ),
    );
  await d.start({});
  assert.equal((await d.getEcg()).data.ecg.documentedSampleRateHz, 125);
  assert.equal((await d.getPressure()).data.pressure.pressureRaw, 65535);
  assert.equal((await d.getHeartRate()).data.heartRate.values[0], 300);
  assert.equal((await d.getProfile()).data.profile.model, "BP3A");
  assert.equal((await d.api.connection().getConfig()).data.volumeRaw, 26);
  assert.equal("specific" in d, false);
  await d.disconnect();
});
test("common BP/ECG indexes filter UID in normalized and raw blocks while full native index remains explicit", async () => {
  for (const kind of ["blood-pressure", "ecg"]) {
    const p = bp3Peer(),
      d = handle(
        bp.viatomBp3IndexDevice(
          kind === "blood-pressure"
            ? { bloodPressure: true, profile: true }
            : { heartRate: true, profile: true },
          {
            ...bp3StoredPolicy,
            kind,
            expectedUid: 123,
            source: p.options.source,
            bytes: bp3Index(kind),
          },
        ),
      );
    await d.start({});
    assert.equal((await d.getProfile()).data.profile.selectedRecords, 1);
    const r =
      kind === "blood-pressure"
        ? await d.getBloodPressure()
        : await d.getHeartRate();
    assert.equal(r.raw.block.records.length, 1);
    assert.equal(r.raw.block.records[0].uid, 123);
    assert.equal("raw" in r.raw.metadata, false);
    assert.equal(d.api.connection().index().records.length, 3);
    await d.disconnect();
  }
});
test("finite native BP3 index closes END/link before exposing selected records and receipts", async () => {
  const p = bp3Peer({ files: { "bp.list": bp3Index() } }),
    { source, ...native } = p.options,
    d = handle(
      bp.viatomBp3IndexDevice(
        { bloodPressure: true },
        {
          ...bp3StoredPolicy,
          kind: "blood-pressure",
          expectedUid: 123,
          source,
          native,
        },
      ),
    );
  await d.start({});
  assert.equal(p.state.closeCalls, 1);
  assert.equal(p.ends, 1);
  assert.equal(d.api.connection().acquisition().download.family, "bp3");
  assert.equal(
    (await d.getBloodPressure()).data.bloodPressure.records[0].uid,
    123,
  );
  await d.disconnect();
});
test("finite ECG/pressure common readers preserve typed arrays,end-of-stream and caller context", async () => {
  for (const kind of ["ecg", "pressure"]) {
    const p = bp3Peer(),
      d = handle(
        bp.viatomBp3RecordingDevice(
          kind === "ecg"
            ? { ecg: true, profile: true }
            : { pressure: true, profile: true },
          {
            ...stored(kind, kind === "ecg" ? 7 : 3),
            source: p.options.source,
            bytes: kind === "ecg" ? bp3EcgFile() : bp3PressureFile(),
            batchSamples: 2,
          },
        ),
      );
    await d.start({});
    const m = (await d.getProfile()).data.profile;
    assert.equal(m.context.uid, 0xfedcba98);
    const values = [];
    for await (const r of d.stream(kind)) values.push(...r.data[kind].values);
    assert.deepEqual(
      values,
      kind === "ecg" ? [-32768, -1, 0, 1, 32767] : [0, 0x80000000, 0xffffffff],
    );
    assert.equal(d.api.connection().acquisition(), null);
    await d.disconnect();
  }
});
test("native stored acquisition checks time after clean END/close and rejects failed END/forced cleanup/invalid time", async () => {
  for (const mode of ["ok", "end", "close", "time"]) {
    const p = bp3Peer({
      files: { "capture.ecg": bp3EcgFile() },
      endStatus: mode === "end" ? 2 : 1,
    });
    if (mode === "close") p.link.close = async () => ({ forced: true });
    const { source, ...native } = p.options,
      o = stored("ecg");
    if (mode === "time") o.context.timeRawSeconds = 0;
    const d = handle(
      bp.viatomBp3RecordingDevice(
        { ecg: true },
        { ...o, source, native: { ...native, fileName: "capture.ecg" } },
      ),
    );
    if (mode === "ok") {
      await d.start({});
      assert.equal(p.state.closeCalls, 1);
      assert.equal(d.api.connection().acquisition().metadata.model, "BP3A");
      assert.deepEqual(
        [...(await d.getEcg()).data.ecg.values],
        [-32768, -1, 0, 1, 32767],
      );
    } else await assert.rejects(d.start({}));
    await d.disconnect();
  }
});
test("finite factories reject ambiguous sources,shared bytes and unsupported getters before opening hardware", () => {
  const p = bp3Peer();
  for (const bad of [null, false, 0])
    assert.throws(() =>
      bp.viatomBp3RecordingDevice(
        { ecg: true },
        {
          ...stored("ecg"),
          source: p.options.source,
          bytes: bp3EcgFile(),
          native: bad,
        },
      ),
    );
  assert.throws(() =>
    bp.viatomBp3RecordingDevice(
      { heartRate: true },
      { ...stored("ecg"), source: p.options.source, bytes: bp3EcgFile() },
    ),
  );
  assert.throws(() =>
    bp.viatomBp3RecordingDevice(
      { pressure: true },
      { ...stored("ecg"), source: p.options.source, bytes: bp3EcgFile() },
    ),
  );
  assert.deepEqual(p.requests, []);
});
