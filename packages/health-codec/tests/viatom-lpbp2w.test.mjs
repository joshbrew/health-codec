import test from "node:test";
import assert from "node:assert/strict";
import * as lp from "../dist/local/viatom/lpbp2w.js";
import * as all from "../dist/local/viatom.js";
import * as w from "../dist/local/viatom/bp2w.js";
import { createHealthApi } from "../dist/api/index.js";
import { bp2Payload } from "./fixtures/viatom-bp2.mjs";
import { bp2Gatt } from "./fixtures/viatom-bp2-native.mjs";
import {
  indexBytes,
  recordingBytes,
  profile,
  filePolicy,
  recordingPolicy,
  lpPeer,
} from "./fixtures/viatom-lpbp2w.mjs";
const decode = (kind, bytes = indexBytes(kind), other = {}) =>
  lp.decodeViatomLpBp2wIndex(bytes, { ...filePolicy, kind, ...other });
const handle = (definition) => createHealthApi({ d: definition }).device("d");

test("isolated LP and aggregate share canonical factory,error and GATT identity without SDK runtime", () => {
  assert.strictEqual(lp.ViatomError, all.ViatomError);
  assert.strictEqual(lp.createViatomLpBp2w, all.createViatomLpBp2w);
  assert.strictEqual(lp.viatomLpBp2wGatt, w.viatomBp2wGatt);
  assert.equal("listFiles" in lp, false);
});
test("LP live all parameter branches preserve native words and250Hz ECG separately from125Hz files", () => {
  for (const type of [0, 1, 2, 3, 254]) {
    const bytes = bp2Payload({ type }),
      r = lp.decodeViatomLpBp2wLive(bytes, profile);
    assert.equal(r.profile, profile.profile);
    assert.equal(r.parameter.type, type);
    assert.equal(r.wave.values.at(-1), 32767);
    assert.deepEqual(r.raw, bytes);
    assert.equal(
      r.wave.documentedSampleRateHz,
      type === 2 || type === 3 ? 250 : null,
    );
  }
  assert.throws(() =>
    lp.decodeViatomLpBp2wLive(bp2Payload(), { profile: "bp2w-sdk139-rt" }),
  );
});
test("LP config preserves all volume codes and the full audited config prefix", () => {
  for (let i = 0; i < 256; i++) {
    const b = new Uint8Array(40);
    b[24] = 0x81;
    b[25] = 4;
    b[26] = i;
    const r = lp.decodeViatomLpBp2wConfig(b);
    assert.equal(r.volumeRaw, i);
    assert.equal(r.volume, i <= 3 ? i : null);
    assert.equal(r.soundOn, true);
    assert.equal(r.averageIntervalSeconds, 120);
    assert.deepEqual(r.raw, b);
  }
  for (const n of [0, 26, 27, 35])
    assert.throws(() => lp.decodeViatomLpBp2wConfig(new Uint8Array(n)));
});
test("37-byte BP rows preserve unsigned UID/time,status,flags,reserved bytes and unknown units", () => {
  const b = indexBytes(),
    r = decode("blood-pressure", b),
    row = r.records[0];
  assert.equal(row.uid, 0xfedcba98);
  assert.equal(row.timeRawSeconds, 0xf1234567);
  assert.equal(row.sdkSignedTimeSeconds, 0xf1234567 | 0);
  assert.equal(row.clockBasis, "native-seconds-unresolved");
  assert.deepEqual(
    [row.systolicRaw, row.diastolicRaw, row.meanRaw, row.pulseRate],
    [300, 200, 230, 80],
  );
  assert.equal(row.statusCodeRaw, 251);
  assert.equal(row.intervalRaw, 600);
  assert.equal(row.resultFlagsRaw, 0x83);
  assert.equal(row.irregular, true);
  assert.equal(row.movement, true);
  assert.equal(row.code21Raw, 127);
  assert.equal(row.pressureUnit, "native");
  assert.equal(row.raw.length, 37);
  assert.equal(row.raw[36], 0xa5);
  assert.equal(r.records[1].uploaded, false);
  assert.equal(r.records[1].uploadCodeRaw, 255);
  b.fill(0);
  assert.equal(r.raw[0], 7);
  assert.equal(r.records[0].raw[36], 0xa5);
});
test("46-byte ECG rows decode duration/summary/diagnostic sentinel with no waveform invention", () => {
  const r = decode("ecg").records[0];
  assert.equal(r.recordingSecondsRaw, 0xffffffff);
  assert.equal(r.sdkRecordingSeconds, -1);
  assert.equal(r.diagnosis.status, "lead-off");
  assert.equal(r.diagnosis.fastHeartRate, false);
  assert.deepEqual(
    [r.heartRate, r.qrsRaw, r.pvcsRaw, r.qtcRaw],
    [300, 600, 22, 700],
  );
  assert.equal(r.raw.length, 46);
  assert.equal(r.raw[45], 0xa5);
  assert.equal("fileName" in r, false);
});
test("variable users preserve UTF8,full unsigned AID/UID,decimal civil birthday and opaque icon", () => {
  const r = decode("users").records[0];
  assert.equal(r.aid, 0x89abcdef);
  assert.equal(r.uid, 0xfedcba98);
  assert.equal(r.firstName, " Zoë_");
  assert.equal(r.lastName, "李");
  assert.equal(r.birthday, "2024-02-29");
  assert.equal(r.heightRaw, 1752);
  assert.equal(r.heightSdkScaled, 175.2);
  assert.equal(r.weightSdkScaled, 68);
  assert.equal(r.genderRaw, 255);
  assert.equal(r.iconRaw.length, 6);
  assert.equal(r.iconRaw[0], 0xa5);
  const b = indexBytes("users", [1]),
    d = new DataView(b.buffer);
  d.setUint32(84, 20230229, true);
  b[20] = 0xff;
  const invalid = decode("users", b).records[0];
  assert.equal(invalid.firstName, null);
  assert.equal(invalid.birthday, null);
  assert.equal(invalid.raw[10], 255);
  d.setUint32(84, 10101, true);
  assert.equal(decode("users", b).records[0].birthday, null);
  b.fill(0, 20, 52);
  b.set(new TextEncoder().encode("\uFEFFSam"), 20);
  assert.equal(decode("users", b).records[0].firstName, "\uFEFFSam");
});
test("all truncated fixed-row tails reject instead of silently dropping rows", () => {
  for (const kind of ["blood-pressure", "ecg"]) {
    const b = indexBytes(kind, [1]);
    assert.equal(decode(kind, b.slice(0, 10)).records.length, 0);
    for (let n = 11; n < b.length; n++)
      assert.throws(() => decode(kind, b.slice(0, n)));
  }
  for (let n = 0; n < 10; n++)
    assert.throws(() => decode("users", new Uint8Array(n)));
});
test("variable user zero/short/overflow/trailing lengths and row/byte capacity are bounded", () => {
  for (const n of [0, 1, 2, 93, 101, 65535]) {
    const b = indexBytes("users", [1]);
    new DataView(b.buffer).setUint16(10, n, true);
    assert.throws(() => decode("users", b));
  }
  const b = new Uint8Array(111);
  b.set(indexBytes("users", [1]));
  assert.throws(() => decode("users", b));
  for (const kind of ["users", "blood-pressure", "ecg"]) {
    assert.throws(() => decode(kind, undefined, { maxRecords: 2 }));
    assert.throws(() => decode(kind, undefined, { maxBytes: 10 }));
    assert.throws(() => decode(kind, undefined, { expectedVersion: 1 }));
    assert.throws(() => decode(kind, undefined, { expectedType: 6 }));
    assert.equal(
      decode(kind, indexBytes(kind, []), { maxRecords: 0 }).records.length,
      0,
    );
  }
  assert.throws(() => decode("users", undefined, { kind: "nope" }));
  assert.throws(() =>
    decode("users", undefined, { profile: "bp2w-sdk139-stored" }),
  );
});
test("LP56 waveform uses full signed counts,explicit scale,and independent one-shot summary HR", () => {
  const b = recordingBytes(),
    r = lp.openViatomLpBp2wRecording(b, {
      ...recordingPolicy,
      calibration: "sdk-0.003098",
    });
  b.fill(0);
  const m = r.metadata();
  assert.equal(m.header.length, 56);
  assert.equal(m.summary.uid, 0xfedcba98);
  assert.equal(m.summary.timeRawSeconds, 0xf1234567);
  assert.equal(m.summary.diagnosis.status, "poor-signal");
  assert.equal(m.sampleRateHz, 125);
  assert.equal(m.samples, 5);
  assert.deepEqual([...r.readHeartRateBlock().data.values], [65535]);
  assert.equal(r.readHeartRateBlock().count, 0);
  const a = r.readBlock(2),
    c = r.readBlock(4096);
  assert.deepEqual(
    [...a.data.values, ...c.data.values],
    [-32768, -1, 0, 1, 32767],
  );
  assert.equal(a.data.millivolts[0], -32768 * 0.003098);
  assert.equal(c.data.startSample, 2);
  assert.equal(c.done, true);
  assert.equal(r.readBlock().count, 0);
  r.close();
  assert.throws(() => r.metadata());
  assert.throws(() => r.readHeartRateBlock());
});
test("stored UID,version,type,alignment and limits are checked before exposing data", () => {
  for (const o of [
    { expectedUid: 123 },
    { expectedVersion: 0 },
    { expectedType: 0 },
    { maxBytes: 56 },
    { maxSamples: 4 },
    { expectedUid: -1 },
    { calibration: "guess" },
  ])
    assert.throws(() =>
      lp.openViatomLpBp2wRecording(recordingBytes(), {
        ...recordingPolicy,
        ...o,
      }),
    );
  for (const n of [0, 48, 55, 57, 65])
    assert.throws(() =>
      lp.openViatomLpBp2wRecording(
        recordingBytes().slice(0, n),
        recordingPolicy,
      ),
    );
  const empty = lp.openViatomLpBp2wRecording(
    recordingBytes({ samples: [] }),
    recordingPolicy,
  );
  assert.equal(empty.readBlock().done, true);
  assert.equal(empty.readBlock().count, 0);
  const r = lp.openViatomLpBp2wRecording(recordingBytes(), recordingPolicy);
  for (const n of [0, -1, 4097, NaN, 1.5]) assert.throws(() => r.readBlock(n));
});
test("diagnostic flags use the canonical manufacturer sentinel precedence", () => {
  for (const [code, status] of [
    [0, "regular"],
    [0xffffffff, "poor-signal"],
    [0xfffffffe, "lead-off"],
    [0x800001ff, "flags"],
  ]) {
    const d = lp
      .openViatomLpBp2wRecording(
        recordingBytes({ result: code }),
        recordingPolicy,
      )
      .metadata().summary.diagnosis;
    assert.equal(d.status, status);
    assert.equal(d.raw, code);
    assert.equal(d.unknownBits, code === 0x800001ff ? 0x80000000 : 0);
  }
});
test("native setup is INFO-only;config/status/live remain explicit and all exact pins recheck", async () => {
  const p = lpPeer(),
    c = lp.createViatomLpBp2w(p.options);
  await c.ready;
  assert.deepEqual(p.requests, [225]);
  assert.equal(c.metadata().info.family, "lpbp2w");
  assert.equal(c.metadata().automaticPolling, false);
  assert.equal((await c.read()).frame.family, "lpbp2w");
  assert.equal((await c.getStatus()).kind, "lpbp2w-status");
  assert.equal((await c.getConfig()).data.volumeRaw, 26);
  await c.getInfo();
  assert.deepEqual(p.requests, [225, 8, 6, 0, 225]);
  await c.close();
  for (const field of ["serial", "branch", "deviceType", "firmware"]) {
    const p = lpPeer();
    const pins = {
      ...p.options.expectedInfo,
      [field]:
        field === "serial"
          ? "OTHER"
          : field === "branch"
            ? "OTHER001"
            : field === "deviceType"
              ? 50
              : [9, 9, 9, 9],
    };
    const c = lp.createViatomLpBp2w({ ...p.options, expectedInfo: pins });
    await assert.rejects(c.ready);
    await c.close();
    assert.equal(p.state.closeCalls, 1);
  }
});
test("native three named indexes use F2/F3/F4 rather than guessed F1;raw receipts and all users retained", async () => {
  const p = lpPeer({
      files: {
        "user.list": indexBytes("users"),
        "bp2nibp.list": indexBytes(),
        "bp2ecg.list": indexBytes("ecg"),
      },
    }),
    c = lp.createViatomLpBp2w(p.options);
  await c.ready;
  for (const kind of ["users", "blood-pressure", "ecg"]) {
    const r = await c.readIndex({ ...filePolicy, kind });
    assert.equal(r.data.records.length, 3);
    assert.equal(r.download.family, "lpbp2w");
    assert.equal(r.download.end.command, 244);
    assert.equal(r.download.complete, true);
  }
  assert.deepEqual(p.names, ["user.list", "bp2nibp.list", "bp2ecg.list"]);
  assert.equal(p.requests.includes(241), false);
  assert.equal(p.ends, 3);
  assert.equal((await c.close()).fileReadClosed, true);
});
test("failed size/END/truncated bodies/observer rejection retain acknowledged cleanup semantics", async () => {
  for (const mode of ["size", "end", "parse", "observer"]) {
    const p = lpPeer({
        files: {
          "bp2ecg.list":
            mode === "parse"
              ? indexBytes("ecg").slice(0, -1)
              : indexBytes("ecg"),
        },
        sizeTail: mode === "size",
        endStatus: mode === "end" ? 2 : 1,
      }),
      c = lp.createViatomLpBp2w(p.options);
    await c.ready;
    await assert.rejects(
      c.readIndex({
        ...filePolicy,
        kind: "ecg",
        download:
          mode === "observer"
            ? {
                onChunk: () => {
                  throw Error("observer");
                },
              }
            : {},
      }),
    );
    const close = await c.close();
    assert.ok(p.ends >= (mode === "end" ? 0 : 1));
    assert.equal(close.fileReadClosed, mode === "end" ? false : true);
  }
});
test("concurrent index/live demand rejects busy without interleaving the native transaction", async () => {
  const p = lpPeer({ files: { "bp2nibp.list": indexBytes() } }),
    c = lp.createViatomLpBp2w(p.options);
  await c.ready;
  const a = c.readIndex({ ...filePolicy, kind: "blood-pressure" });
  await assert.rejects(c.read(), (e) => e.code === "busy");
  await a;
  assert.equal(p.requests.includes(8), false);
  await c.read();
  const end = p.requests.indexOf(244);
  assert.equal(p.requests.indexOf(8), end + 1);
  await c.close();
});
test("BP2W and LP isolated entries cannot claim the same link concurrently", async () => {
  const p = lpPeer(),
    a = lp.createViatomLpBp2w(p.options);
  await a.ready;
  const b = w.createViatomBp2w({ ...p.options, profile: "bp2w-sdk139-rt" });
  await assert.rejects(b.ready);
  await b.close();
  assert.equal(a.closed, false);
  assert.equal(p.state.closeCalls, 0);
  await a.close();
});
test("selected browser/Capacitor-compatible device opens the same protocol without scanning", async () => {
  const p = bp2Gatt(lp.viatomLpBp2wGatt),
    c = lp.createViatomLpBp2w({ ...p.options, ...profile });
  await c.ready;
  assert.equal((await c.read()).data.profile, profile.profile);
  assert.equal((await c.close()).linkClosed, true);
  assert.equal(p.device.gatt.connected, false);
});
test("common live getters preserve typed raw and native config tools on one .api", async () => {
  const p = lpPeer(),
    d = handle(
      lp.viatomLpBp2wDevice(
        { ecg: true, heartRate: true, profile: true },
        p.options,
      ),
    );
  await d.start({});
  const r = await d.getEcg();
  assert.equal(r.raw.kind, "lpbp2w-live");
  assert.equal(r.data.ecg.documentedSampleRateHz, 250);
  assert.equal((await d.getProfile()).data.profile.info.family, "lpbp2w");
  assert.equal((await d.api.connection().getConfig()).data.volumeRaw, 26);
  assert.equal("specific" in d, false);
  await d.disconnect();
});
test("common finite indexes filter exact UID in normalized AND raw output;profile does not consume rows", async () => {
  const p = lpPeer(),
    bytes = indexBytes(),
    d = handle(
      lp.viatomLpBp2wIndexDevice(
        { bloodPressure: true, heartRate: true, profile: true },
        {
          ...filePolicy,
          kind: "blood-pressure",
          expectedUid: 0xfedcba98,
          bytes,
          source: p.options.source,
          batchRecords: 1,
        },
      ),
    );
  bytes.fill(0);
  await d.start({});
  assert.equal((await d.getProfile()).data.profile.selectedRecords, 2);
  const a = await d.getBloodPressure();
  assert.equal(a.data.bloodPressure.records[0].pulseRate, 80);
  assert.equal(a.raw.block.records[0].uid, 0xfedcba98);
  assert.equal("raw" in a.raw.metadata, false);
  assert.equal((await d.getHeartRate()).data.heartRate.values[0], 82);
  const tail = [];
  for await (const r of d.stream("bloodPressure")) tail.push(r);
  assert.equal(tail.length, 0);
  assert.equal(d.api.connection().index().records.length, 3);
  await d.disconnect();
});
test("ECG index offers summary HR only;empty UID selection finishes the finite stream without polling", async () => {
  const p = lpPeer();
  for (const uid of [123, 456]) {
    const d = handle(
      lp.viatomLpBp2wIndexDevice(
        { heartRate: true },
        {
          ...filePolicy,
          kind: "ecg",
          expectedUid: uid,
          bytes: indexBytes("ecg"),
          source: p.options.source,
        },
      ),
    );
    await d.start({});
    const values = [];
    for await (const r of d.stream("heartRate"))
      values.push(...r.data.heartRate.values);
    assert.deepEqual(values, uid === 123 ? [301] : []);
    await d.disconnect();
  }
  assert.throws(() =>
    lp.viatomLpBp2wIndexDevice(
      { bloodPressure: true },
      {
        ...filePolicy,
        kind: "ecg",
        expectedUid: 1,
        bytes: indexBytes("ecg"),
        source: p.options.source,
      },
    ),
  );
});
test("finite native index fixes its filename and closes END/link before exposure", async () => {
  const p = lpPeer({ files: { "bp2nibp.list": indexBytes() } }),
    { source, ...native } = p.options,
    d = handle(
      lp.viatomLpBp2wIndexDevice(
        { bloodPressure: true },
        {
          ...filePolicy,
          kind: "blood-pressure",
          expectedUid: 123,
          source,
          native,
        },
      ),
    );
  await d.start({});
  assert.deepEqual(p.names, ["bp2nibp.list"]);
  assert.equal(p.state.closeCalls, 1);
  assert.equal(p.ends, 1);
  assert.equal(d.api.connection().acquisition().close.fileReadClosed, true);
  const r = await d.getBloodPressure();
  assert.equal(r.data.bloodPressure.records.length, 1);
  assert.equal(r.data.bloodPressure.records[0].uid, 123);
  await d.disconnect();
});
test("finite native ECG retains receipts,uses independent HR,and refuses wrong UID/failed close", async () => {
  for (const mode of ["ok", "uid", "close"]) {
    const p = lpPeer({ files: { "capture.ecg": recordingBytes() } });
    if (mode === "close") p.link.close = async () => ({ forced: true });
    const { source, ...native } = p.options,
      d = handle(
        lp.viatomLpBp2wRecordingDevice(
          { ecg: true, heartRate: true, profile: true },
          {
            ...recordingPolicy,
            expectedUid: mode === "uid" ? 123 : recordingPolicy.expectedUid,
            source,
            native: { ...native, fileName: "capture.ecg" },
            batchSamples: 2,
          },
        ),
      );
    if (mode !== "ok") await assert.rejects(d.start({}));
    else {
      await d.start({});
      const values = [];
      for await (const r of d.stream("ecg")) values.push(...r.data.ecg.values);
      assert.deepEqual(values, [-32768, -1, 0, 1, 32767]);
      assert.deepEqual(
        [...(await d.getHeartRate()).data.heartRate.values],
        [65535],
      );
      assert.equal(
        d.api.connection().acquisition().metadata.info.family,
        "lpbp2w",
      );
      assert.equal("bytes" in d.api.connection().acquisition().download, false);
    }
    if (mode !== "close") assert.equal(p.state.closeCalls, 1);
    await d.disconnect();
  }
});
test("finite factories reject ambiguous source selections and shared memory without connecting", () => {
  const p = lpPeer();
  for (const bad of [null, false, 0])
    assert.throws(() =>
      lp.viatomLpBp2wRecordingDevice(
        { ecg: true },
        {
          ...recordingPolicy,
          source: p.options.source,
          native: bad,
          bytes: recordingBytes(),
        },
      ),
    );
  assert.throws(() =>
    lp.viatomLpBp2wRecordingDevice(
      { ecg: true },
      {
        ...recordingPolicy,
        source: p.options.source,
        bytes: new Uint8Array(new SharedArrayBuffer(60)),
      },
    ),
  );
  assert.deepEqual(p.requests, []);
});
