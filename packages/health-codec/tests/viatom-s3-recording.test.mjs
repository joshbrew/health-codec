import test from "node:test";
import assert from "node:assert/strict";
import * as s3 from "../dist/local/viatom/oxy-s3.js";
import * as all from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  s3StoredFile,
  s3StoredPolicy,
  s3FilePeer,
} from "./fixtures/viatom-s3-recording.mjs";
import { source, gattFixture } from "./fixtures/viatom.mjs";
import { nativeName } from "./fixtures/viatom-files.mjs";
const handle = (
  options,
  mapping = {
    sleep: true,
    oxygenSaturation: true,
    heartRate: true,
    activity: true,
    profile: true,
  },
) =>
  createHealthApi({ d: s3.viatomS3RecordingDevice(mapping, options) }).device(
    "d",
  );
test("S3 stored exports share aggregate identity;internal policies remain private", () => {
  assert.strictEqual(s3.openViatomS3Recording, all.openViatomS3Recording);
  assert.strictEqual(s3.createViatomS3File, all.createViatomS3File);
  for (const name of ["s3RecordingPolicy", "snapshotS3File"])
    assert.equal(name in all, false);
});
test("both explicitly selected S3 layouts retain full headers,summary fields,native clocks and four-byte rows", () => {
  for (const layout of ["header80", "trailer88"]) {
    const b = s3StoredFile(layout),
      r = s3.openViatomS3Recording(b, s3StoredPolicy(layout)),
      m = r.metadata(),
      modern = layout === "trailer88";
    assert.equal(m.model, "BBSM S3");
    assert.equal(m.sdkModelId, 199);
    assert.equal(m.header.length, modern ? 10 : 80);
    assert.equal(m.trailer?.length ?? null, modern ? 88 : null);
    assert.equal(m.summary.averageHeartRateRaw, modern ? 254 : 65535);
    assert.equal(m.summary.asleepTimeRaw, 60000);
    assert.equal(m.summary.averageSpo2Raw, 96);
    assert.equal(m.summary.minimumSpo2Raw, 51);
    assert.equal(m.summary.drops3Raw, 200);
    assert.equal(m.summary.drops4Raw, 201);
    assert.equal(m.summary.asleepPercentRaw, 97);
    assert.equal(m.summary.durationBelow90Raw, 50000);
    assert.equal(m.summary.dropsBelow90Raw, 202);
    assert.equal(m.summary.oxygenScoreRaw, 255);
    assert.equal(m.summary.stepsRaw, 0xfedcba98);
    assert.equal(m.summary.startTimestampRaw, 0x80000000);
    assert.equal(m.summary.endTimestampRaw, 0x80000001);
    assert.equal(m.summary.totalDurationRaw, 0x80000005);
    assert.equal(m.summary.wakeCountRaw, 253);
    assert.equal(m.sampleRateHz, null);
    assert.equal(m.integrity, "unverified");
    assert.equal(m.samples, 3);
    assert.equal(m.durationRaw, modern ? 12 : 65535);
    assert.equal(m.declaredSizeRaw, modern ? 3 : b.length);
    assert.equal(m.sourceTimeRaw, modern ? 0xf1234567 : null);
    assert.equal(m.calendar?.valid ?? null, modern ? null : true);
    const a = r.readBlock(2),
      c = r.readBlock(2);
    assert.equal(c.start, 2);
    assert.equal(c.done, true);
    assert.deepEqual([...a.data.spo2, ...c.data.spo2], [97, 255, 0]);
    assert.deepEqual([...a.data.pulseRate, ...c.data.pulseRate], [65, 255, 0]);
    assert.deepEqual([...a.data.motionSdk, ...c.data.motionSdk], [2, 126, 0]);
    assert.deepEqual(
      [...a.data.sleepStatusRaw, ...c.data.sleepStatusRaw],
      [2, 15, 0],
    );
    assert.equal(a.data.validity, "not-specified");
    assert.equal(a.data.clockBasis, "sample-index");
    assert.equal(c.data.startSample, 2);
    assert.equal(r.readBlock().count, 0);
    r.close();
    r.close();
    for (const f of [() => r.bytes(), () => r.metadata(), () => r.readBlock()])
      assert.throws(f, (e) => e.code === "closed");
  }
});
test("all65536 packed motion/sleep byte pairs retain full source values and independent SDK bit/nibble projections", () => {
  const rows = Array.from({ length: 65536 }, (_, n) => [
    255,
    255,
    n & 255,
    n >> 8,
  ]);
  for (const layout of ["header80", "trailer88"]) {
    const r = s3.openViatomS3Recording(
      s3StoredFile(layout, rows),
      s3StoredPolicy(layout),
    );
    let n = 0;
    while (n < rows.length) {
      const b = r.readBlock(4096);
      for (let i = 0; i < b.count; i++, n++) {
        assert.equal(b.data.motionFlagsRaw[i], n & 255);
        assert.equal(b.data.motionSdk[i], (n & 63) * 2);
        assert.equal(b.data.remindHeartRate[i], (n >> 6) & 1);
        assert.equal(b.data.remindSpo2[i], (n >> 7) & 1);
        assert.equal(b.data.sleepFlagsRaw[i], n >> 8);
        assert.equal(b.data.quietRaw[i], (n >> 8) & 15);
        assert.equal(b.data.sleepStatusRaw[i], n >> 12);
      }
    }
    assert.equal(n, 65536);
  }
});
test("metadata/raw snapshots and offset views are isolated;invalid native calendar is retained without timezone conversion", () => {
  const b = s3StoredFile(),
    storage = new Uint8Array(b.length + 5);
  storage.set(b, 2);
  const r = s3.openViatomS3Recording(
    storage.subarray(2, 2 + b.length),
    s3StoredPolicy(),
  );
  storage.fill(0);
  const m = r.metadata();
  m.header.fill(0);
  m.summary.stepsRaw = 0;
  const raw = r.bytes();
  raw.fill(0);
  r.readBlock(1).data.raw.fill(0);
  assert.deepEqual(r.bytes(), b);
  assert.equal(r.metadata().summary.stepsRaw, 0xfedcba98);
  b[4] = 0;
  const invalid = s3.openViatomS3Recording(b, s3StoredPolicy()).metadata();
  assert.equal(invalid.calendar.month, 0);
  assert.equal(invalid.calendar.valid, false);
});
test("explicit layout/version/type/model/channel pins,complete sizes/alignment and budgets reject instead of SDK truncation/fallback", () => {
  for (const layout of ["header80", "trailer88"]) {
    const b = s3StoredFile(layout),
      p = s3StoredPolicy(layout);
    for (const change of [
      { expectedVersion: 0 },
      { expectedType: 0 },
      { maxBytes: b.length - 1 },
      { maxSamples: 2 },
      { maxSamples: -1 },
      { expectedVersion: 256 },
    ])
      assert.throws(() => s3.openViatomS3Recording(b, { ...p, ...change }));
    for (const input of [
      b.slice(0, -1),
      Uint8Array.of(...b, 0),
      b.slice(0, 40),
      [],
      null,
    ])
      assert.throws(() => s3.openViatomS3Recording(input, p));
    const shared = new Uint8Array(new SharedArrayBuffer(b.length));
    shared.set(b);
    assert.throws(() => s3.openViatomS3Recording(shared, p));
    const changed = b.slice();
    new DataView(changed.buffer).setUint32(
      layout === "header80" ? 9 : changed.length - 88 + 12,
      2,
      true,
    );
    assert.throws(() => s3.openViatomS3Recording(changed, p));
    if (layout === "trailer88")
      for (const change of [
        { expectedDeviceModel: 1 },
        { expectedChannelType: 0 },
        { expectedChannelBytes: 0 },
        { checksum: undefined },
        { checksum: "require" },
      ])
        assert.throws(() => s3.openViatomS3Recording(b, { ...p, ...change }));
    const r = s3.openViatomS3Recording(b, p);
    for (const n of [0, -1, NaN, 1.1, 4097])
      assert.throws(() => r.readBlock(n));
  }
  const modern = s3StoredFile("trailer88");
  modern[modern.length - 84] ^= 1;
  assert.throws(() =>
    s3.openViatomS3Recording(modern, s3StoredPolicy("trailer88")),
  );
  assert.throws(() =>
    s3.openViatomS3Recording(s3StoredFile(), {
      ...s3StoredPolicy(),
      checksum: "preserve",
    }),
  );
});
test("empty S3 recording is finite;checksum words remain unverified rather than guessed", async () => {
  for (const layout of ["header80", "trailer88"]) {
    const b = s3StoredFile(layout, []),
      r = s3.openViatomS3Recording(b, {
        ...s3StoredPolicy(layout),
        maxSamples: 0,
      });
    assert.equal(r.readBlock().done, true);
    assert.equal(
      r.metadata().checksumRaw,
      layout === "trailer88" ? 0xfedcba98 : null,
    );
    const d = handle({ ...s3StoredPolicy(layout), source, bytes: b });
    await d.start({});
    let count = 0;
    for await (const _ of d.stream("sleep")) count++;
    assert.equal(count, 0);
    await d.disconnect();
  }
});
test("finite common sleep/HR/SpO2/activity getters expose native codes/raw metadata and one shared cursor", async () => {
  const d = handle({
    ...s3StoredPolicy(),
    source,
    bytes: s3StoredFile(),
    batchSamples: 1,
  });
  await d.start({});
  const c = d.api.connection();
  assert.equal(c.acquisition(), null);
  assert.equal((await d.getProfile()).data.profile.samples, 3);
  const s = await d.getSleep();
  assert.equal(s.data.sleep.summary.startTimestampRaw, 0x80000000);
  assert.deepEqual([...s.data.sleep.samples.sleepStatusRaw], [2]);
  assert.equal(s.raw.source.targetUserId, "fixture-owner");
  assert.equal(s.raw.block.data.sleepFlagsRaw[0], 0x21);
  assert.deepEqual([...(await d.getHeartRate()).data.heartRate.values], [255]);
  assert.deepEqual(
    [...(await d.getOxygenSaturation()).data.oxygenSaturation.values],
    [0],
  );
  assert.equal(d.api.stats().pulls, 4);
  await d.disconnect();
  assert.equal(c.closed, true);
});
test("both native wire families open only selected GATT,send INFO only and return independent S3 file metadata", async () => {
  for (const family of ["oxy", "oxy2"]) {
    const p = s3FilePeer(family),
      g = gattFixture(family, all.viatomGatt[family], { peer: p }),
      c = s3.createViatomS3File(g.options);
    try {
      await c.ready;
      assert.equal(c.metadata().model, "BBSM S3");
      assert.equal(c.metadata().sdkModelId, 199);
      assert.equal(c.metadata().family, family);
      assert.equal(c.metadata().recordingProfile, "oxy-s3-stored-sdk139");
      assert.equal("read" in c, false);
      assert.equal("setStreaming" in c, false);
      assert.deepEqual(
        p.calls.map((b) => b[1]),
        [family === "oxy" ? 20 : 225],
      );
      assert.deepEqual(g.requested, [
        all.viatomGatt[family].service,
        all.viatomGatt[family].command,
        all.viatomGatt[family].response,
      ]);
    } finally {
      await c.close();
    }
  }
});
test("compact native acquisition completes END/clean link close before exposing either stored layout and typed receipt", async () => {
  for (const wireFamily of ["oxy", "oxy2"])
    for (const layout of ["header80", "trailer88"]) {
      const p = s3FilePeer(wireFamily, layout),
        { source, ...native } = p.options,
        d = handle({
          ...s3StoredPolicy(layout),
          source,
          native: { ...native, fileName: nativeName },
          batchSamples: 2,
        });
      await d.start({});
      assert.equal(p.fileState.ends, 1);
      assert.equal(p.state.closeCalls, 1);
      const receipt = d.api.connection().acquisition();
      assert.equal(receipt.metadata.family, wireFamily);
      assert.equal(receipt.download.complete, true);
      assert.equal(receipt.close.fileReadClosed, true);
      assert.equal(receipt.close.forced, false);
      const values = [];
      for await (const r of d.stream("sleep"))
        values.push(...r.data.sleep.samples.sleepFlagsRaw);
      assert.deepEqual(values, [0x21, 0xfe, 0x0f]);
      await d.disconnect();
    }
});
test("native INFO refresh/list enforce exact stable pins and retain raw F1 slots/complete bytes", async () => {
  for (const family of ["oxy", "oxy2"]) {
    const p = s3FilePeer(family),
      c = s3.createViatomS3File(p.options);
    try {
      await c.ready;
      assert.equal((await c.listFiles()).files[0].name, nativeName);
      await c.getInfo();
      const f = await c.readFile(nativeName);
      assert.equal(f.family, family);
      assert.deepEqual(f.bytes, s3StoredFile("trailer88"));
    } finally {
      await c.close();
    }
  }
  const p = s3FilePeer("oxy2"),
    expected = p.options.expectedInfoPayload.slice();
  expected[38] ^= 1;
  const c = s3.createViatomS3File({
    ...p.options,
    expectedInfoPayload: expected,
  });
  await assert.rejects(c.ready);
  await c.close();
  assert.equal(p.state.closeCalls, 1);
});
test("native END failure,forced close,byte limits and malformed body withhold finite data", async () => {
  for (const failure of ["end", "close", "budget", "body"]) {
    const p = s3FilePeer("oxy2", "trailer88", {
      endStatus: failure === "end" ? 2 : 1,
      ...(failure === "body" ? { bytes: new Uint8Array(100) } : {}),
    });
    if (failure === "close") p.link.close = async () => ({ forced: true });
    const { source, ...native } = p.options;
    const d = handle({
      ...s3StoredPolicy("trailer88"),
      source,
      native: { ...native, fileName: nativeName },
      ...(failure === "budget" ? { maxBytes: 99 } : {}),
    });
    await assert.rejects(d.start({}));
    await d.disconnect();
  }
});
test("definitions snapshot bytes/pins/download options and reject ambiguous sources or unsupported metrics before I/O", async () => {
  const bytes = s3StoredFile(),
    d = handle({ ...s3StoredPolicy(), source, bytes });
  bytes.fill(0);
  await d.start({});
  assert.equal((await d.getSleep()).data.sleep.samples.spo2[0], 97);
  await d.disconnect();
  const p = s3FilePeer(),
    { source: src, ...native } = p.options,
    options = {
      ...s3StoredPolicy("trailer88"),
      source: src,
      native: { ...native, fileName: nativeName },
    },
    n = handle(options);
  options.native.expectedInfoPayload.fill(0);
  options.native.fileAccess.maxChunkBytes = 0;
  options.native.fileName = "bad/name";
  await n.start({});
  assert.equal((await n.getSleep()).data.sleep.samples.spo2[0], 97);
  await n.disconnect();
  for (const mapping of [{}, { ppg: true }, { sleep: false }])
    assert.throws(() =>
      handle({ ...s3StoredPolicy(), source, bytes: s3StoredFile() }, mapping),
    );
  for (const mode of [null, false, {}, native])
    assert.throws(() =>
      handle({
        ...s3StoredPolicy(),
        source,
        bytes: s3StoredFile(),
        native: mode,
      }),
    );
  assert.equal(p.state.closeCalls, 1);
});
test("native workflows reject mixed identity/auth/automatic controls before hardware and do not fall back radios", async () => {
  for (const family of ["oxy", "oxy2"]) {
    const p = s3FilePeer(family);
    for (const bad of [
      { model: "BBSM S2" },
      { profile: "oxy-s3-sdk139-plaintext" },
      { wireFamily: "other" },
      { streams: {} },
      { authentication: {} },
      { waveform: false },
      { hid: {} },
      { family: "oxy2" },
      ...(family === "oxy"
        ? [
            { expectedInfoPayload: undefined },
            {
              fileAccess: {
                mode: "host-prepared-plaintext",
                maxChunkBytes: 32,
              },
            },
          ]
        : [
            { expectedInfo: {} },
            { expectedInfoPayload: undefined },
            { fileAccess: undefined },
            { fileAccess: { mode: "t8520-no-reply" } },
            {
              fileAccess: { mode: "host-prepared-plaintext", maxChunkBytes: 0 },
            },
          ]),
    ])
      assert.throws(() => s3.createViatomS3File({ ...p.options, ...bad }));
    assert.equal(p.calls.length, 0);
    const wrong = gattFixture(
        family,
        all.viatomGatt[family === "oxy" ? "oxy2" : "oxy"],
        { peer: p },
      ),
      c = s3.createViatomS3File(wrong.options);
    await assert.rejects(c.ready);
    await c.close();
    assert.deepEqual(wrong.requested, [all.viatomGatt[family].service]);
  }
});
test("native cancellation during incomplete transfer closes owned session without exposing a parsed recording", async () => {
  const p = s3FilePeer("oxy2", "trailer88", { holdChunk: true }),
    { source, ...native } = p.options,
    d = handle({
      ...s3StoredPolicy("trailer88"),
      source,
      native: { ...native, fileName: nativeName },
    }),
    opening = d.start({});
  await new Promise((r) => setTimeout(r, 10));
  const closing = d.disconnect();
  await assert.rejects(opening);
  await closing;
  assert.equal(p.state.closeCalls, 1);
});
