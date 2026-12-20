import test from "node:test";
import assert from "node:assert/strict";
import {
  openViatomPulsebitRecording,
  openViatomPulsebitIndex,
  viatomPulsebitRecordingDevice,
  viatomPulsebitModels,
} from "../dist/local/viatom/pulsebit.js";
import {
  openViatomPulsebitRecording as rootReader,
  ViatomError,
} from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  pulsebitRecording,
  pulsebitOptions,
  pulsebitIndexRow,
  pulsebitIndexOptions,
  pulsebitCounts,
  pulsebitHeartRates,
  pulsebitSource,
} from "./fixtures/viatom-pulsebit.mjs";
const code = (c) => (e) => e instanceof ViatomError && e.code === c;
test("Pulsebit and HHM4 have one canonical public reader and distinct immutable selector metadata", () => {
  assert.equal(rootReader, openViatomPulsebitRecording);
  assert.ok(Object.isFrozen(viatomPulsebitModels));
  for (const [model, id] of [
    ["Pulsebit", 9],
    ["HHM4", 76],
  ]) {
    const r = openViatomPulsebitRecording(
      pulsebitRecording(),
      pulsebitOptions(model),
    );
    assert.equal(r.metadata().model, model);
    assert.equal(r.metadata().sdkModelId, id);
    assert.equal(r.metadata().integrity, "unverified");
    r.close();
  }
});
test("strict44-byte body preserves every summary/reserved field and original signed source word without implicit doubling", () => {
  const bytes = pulsebitRecording(),
    r = openViatomPulsebitRecording(bytes, pulsebitOptions()),
    m = r.metadata(),
    b = r.readBlock();
  assert.equal(m.sourceWords, pulsebitCounts.length);
  assert.equal(m.samples, pulsebitCounts.length);
  assert.equal(m.sourceSampleRateHz, null);
  assert.equal(m.documentedSdkDisplayRateHz, 500);
  assert.equal(m.sdkRecordingSeconds, pulsebitHeartRates.length);
  assert.equal(m.index, null);
  assert.deepEqual(m.header, bytes.slice(0, 44));
  assert.deepEqual(m.reserved, bytes.slice(24, 44));
  assert.equal(m.summary.heartRate, 65535);
  assert.equal(m.summary.stRaw, -32768);
  assert.equal(m.summary.sdkStValue, Math.fround(-327.68));
  assert.equal(m.summary.qrsRaw, 65534);
  assert.equal(m.summary.pvcsRaw, 0x1234);
  assert.equal(m.summary.qtcRaw, 0x5678);
  assert.equal(m.summary.qtRaw, 0xfedc);
  assert.equal(m.summary.measureMode, 255);
  assert.equal(m.summary.filterMode, 254);
  assert.deepEqual([...b.data.values], pulsebitCounts);
  assert.deepEqual(
    [...b.data.provenance],
    pulsebitCounts.map(() => 0),
  );
  assert.deepEqual(
    [...b.data.sourceIndices],
    pulsebitCounts.map((_, i) => i),
  );
  assert.equal(b.data.validity, "not-specified");
  assert.equal(b.data.millivolts, null);
  assert.equal(b.done, true);
  assert.equal(r.readBlock().count, 0);
  assert.deepEqual(r.bytes(), bytes);
  r.close();
});
test("native HR keeps unsigned widths,unknown sample validity,and an independent cursor/clock", () => {
  const r = openViatomPulsebitRecording(pulsebitRecording(), pulsebitOptions());
  assert.equal(r.readBlock(1).start, 0);
  const hr = r.readHeartRateBlock(3);
  assert.deepEqual([...hr.data.values], pulsebitHeartRates.slice(0, 3));
  assert.equal(hr.data.invalid, null);
  assert.equal(hr.data.validity, "not-specified");
  assert.equal(hr.data.sampleRateHz, null);
  assert.equal(hr.data.clockBasis, "heart-rate-record-index");
  assert.equal(r.readBlock(1).start, 1);
  assert.deepEqual([...r.readHeartRateBlock().data.values], [255, 256, 65535]);
  assert.equal(r.readHeartRateBlock().done, true);
  r.close();
});
test("explicit SDK2x preserves midpoint truncation,original words and final display padding across odd block boundaries", () => {
  const input = [-32768, 32767, -3, 0, 3],
    expected = [-32768, 0, 32767, 16382, -3, -1, 0, 1, 3, 0];
  for (const width of [1, 2, 3, 7, 4096]) {
    const r = openViatomPulsebitRecording(
        pulsebitRecording({ counts: input }),
        {
          ...pulsebitOptions(),
          waveform: "sdk-linear-2x",
          calibration: "sdk-ratio",
        },
      ),
      values = [],
      provenance = [],
      indices = [];
    for (;;) {
      const b = r.readBlock(width);
      values.push(...b.data.values);
      provenance.push(...b.data.provenance);
      indices.push(...b.data.sourceIndices);
      assert.equal(b.data.clockBasis, "sdk-display-index");
      for (let i = 0; i < b.count; i++)
        assert.equal(b.data.millivolts[i], b.data.values[i] * (4033 / 3145632));
      if (b.done) break;
    }
    assert.deepEqual(values, expected);
    assert.deepEqual(provenance, [0, 1, 0, 1, 0, 1, 0, 1, 0, 2]);
    assert.deepEqual(indices, [0, 1, 1, 2, 2, 3, 3, 4, 4, 0xffffffff]);
    assert.equal(r.metadata().samples, 10);
    r.close();
  }
});
test("source and SDK2x cover every signed16 source value without dropping or saturating any word", () => {
  const counts = Array.from({ length: 65536 }, (_, i) => i - 32768),
    bytes = pulsebitRecording({ counts, heartRates: [] });
  for (const waveform of ["source", "sdk-linear-2x"]) {
    const r = openViatomPulsebitRecording(bytes, {
      ...pulsebitOptions(),
      waveform,
    });
    let seen = 0;
    for (;;) {
      const b = r.readBlock(4093);
      for (let i = 0; i < b.count; i++) {
        const j = b.start + i;
        if (waveform === "source" || j % 2 === 0) {
          assert.equal(
            b.data.values[i],
            counts[waveform === "source" ? j : j / 2],
          );
          seen++;
        } else if (j === 131071) assert.equal(b.data.provenance[i], 2);
        else
          assert.equal(
            b.data.values[i],
            Math.trunc((counts[(j - 1) / 2] + counts[(j + 1) / 2]) / 2) || 0,
          );
      }
      if (b.done) break;
    }
    assert.equal(seen, 65536);
    r.close();
  }
});
test("diagnosis preserves all32 bits and product-specific special words without borrowing ER2 FE/FD statuses", () => {
  for (const word of [
    0, 0xffffffff, 0xfffffffe, 0xfffffffd, 0x80000000, 1, 2, 4, 8, 16, 32, 64,
    128, 256, 512, 1024, 0x7ff,
  ]) {
    const r = openViatomPulsebitRecording(
        pulsebitRecording({ result: word }),
        pulsebitOptions(),
      ),
      d = r.metadata().summary.diagnosis;
    assert.equal(d.raw, word);
    assert.equal(
      d.status,
      word === 0 ? "regular" : word === 0xffffffff ? "poor-signal" : "flags",
    );
    const flags = [
      "isFastHr",
      "isSlowHr",
      "isIrregular",
      "isPvcs",
      "isHeartPause",
      "isFibrillation",
      "isWideQrs",
      "isProlongedQtc",
      "isShortQtc",
      "isStElevation",
      "isStDepression",
    ];
    flags.forEach((key, i) =>
      assert.equal(d[key], word !== 0xffffffff && !!(word & (1 << i))),
    );
    assert.equal(
      d.unknownBits,
      word === 0xffffffff ? 0 : (word & ~0x7ff) >>> 0,
    );
    r.close();
  }
});
test("17-byte index keeps civil/raw reserved fields,user slots and duplicate rows in source order", () => {
  const a = pulsebitIndexRow(),
    b = pulsebitIndexRow({ year: 2024, month: 2, day: 29, userSlot: 255 }),
    c = pulsebitIndexRow({ month: 13 });
  const bytes = Uint8Array.from([...a, ...b, ...c, ...a]),
    r = openViatomPulsebitIndex(bytes, pulsebitIndexOptions("HHM4")),
    block = r.readBlock(4);
  assert.equal(r.metadata().nativeListFile, "1dlc.dat");
  assert.equal(r.metadata().sdkModelId, 76);
  assert.equal(block.records[0].recordingName, "20261029123456");
  assert.equal(block.records[0].userSlot, 2);
  assert.equal(block.records[1].userSlotKnown, false);
  assert.equal(block.records[1].calendar.valid, true);
  assert.equal(block.records[2].recordingName, null);
  assert.equal(block.records[2].calendar.month, 13);
  assert.deepEqual(block.records[0].raw, a);
  assert.deepEqual(
    block.records[0].reserved,
    Uint8Array.from([...a.slice(9, 15), a[16]]),
  );
  assert.equal(block.records[3].recordingName, block.records[0].recordingName);
  assert.equal(block.done, true);
  r.close();
});
test("index association is optional,explicit and unverified;caller mutation cannot change a reader or metadata", () => {
  const input = pulsebitRecording(),
    row = pulsebitIndexRow(),
    r = openViatomPulsebitRecording(input, {
      ...pulsebitOptions(),
      indexRow: row,
    });
  input.fill(0);
  row.fill(0);
  const m = r.metadata();
  assert.equal(m.indexAssociation, "caller-supplied-unverified");
  assert.equal(m.index.userSlot, 2);
  m.header.fill(0);
  m.index.raw.fill(0);
  assert.equal(r.metadata().index.raw[15], 2);
  assert.equal(r.metadata().header[0], 12);
  const b = r.readBlock(2);
  b.data.values.fill(0);
  b.data.raw.fill(0);
  assert.equal(r.bytes()[44 + 12], 0);
  assert.equal(r.bytes()[44 + 12 + 1], 128);
  r.close();
});
test("truncated/odd/oversized/tail-repaired files and unsupported policies reject before decoded allocation", () => {
  const good = pulsebitRecording();
  for (const b of [
    good.slice(0, 43),
    good.slice(0, -1),
    Uint8Array.from([...good, 0]),
    (() => {
      const b = good.slice();
      b[0] = 3;
      return b;
    })(),
    (() => {
      const b = good.slice();
      new DataView(b.buffer).setUint32(2, 0xfffffffe, true);
      return b;
    })(),
  ])
    assert.throws(
      () => openViatomPulsebitRecording(b, pulsebitOptions()),
      code("format"),
    );
  for (const change of [
    { profile: "auto" },
    { model: "ER1" },
    { model: "__proto__" },
    { checksum: "verify" },
    { waveform: "interpolate" },
    { calibration: "guess" },
    { maxSamples: -1 },
    { maxBytes: Infinity },
  ])
    assert.throws(
      () =>
        openViatomPulsebitRecording(good, { ...pulsebitOptions(), ...change }),
      code("input"),
    );
  assert.throws(
    () =>
      openViatomPulsebitRecording(good, {
        ...pulsebitOptions(),
        maxSamples: 1,
      }),
    code("capacity"),
  );
  assert.throws(
    () =>
      openViatomPulsebitRecording(good, { ...pulsebitOptions(), maxBytes: 44 }),
    code("capacity"),
  );
  assert.throws(
    () => openViatomPulsebitIndex(new Uint8Array(18), pulsebitIndexOptions()),
    code("format"),
  );
  assert.throws(
    () =>
      openViatomPulsebitIndex(pulsebitIndexRow(), {
        ...pulsebitIndexOptions(),
        maxRecords: 0,
      }),
    code("capacity"),
  );
  if (typeof SharedArrayBuffer !== "undefined")
    assert.throws(
      () =>
        openViatomPulsebitRecording(
          new Uint8Array(new SharedArrayBuffer(44)),
          pulsebitOptions(),
        ),
      code("input"),
    );
});
test("empty/index/zero-signal recordings terminate and all cursor methods reject after idempotent close", () => {
  const r = openViatomPulsebitRecording(
    pulsebitRecording({ counts: [], heartRates: [] }),
    pulsebitOptions(),
  );
  assert.equal(r.readBlock().count, 0);
  assert.equal(r.readBlock().done, true);
  assert.equal(r.readHeartRateBlock().done, true);
  r.close();
  r.close();
  for (const fn of [
    () => r.metadata(),
    () => r.bytes(),
    () => r.readBlock(),
    () => r.readHeartRateBlock(),
  ])
    assert.throws(fn, code("closed"));
  const i = openViatomPulsebitIndex(new Uint8Array(), pulsebitIndexOptions());
  assert.equal(i.readBlock().done, true);
  i.close();
  assert.throws(() => i.readBlock(), code("closed"));
});
test("common file getters preserve typed raw outputs and independent end-of-stream state", async () => {
  const d = createHealthApi({
    ecg: viatomPulsebitRecordingDevice(
      { ecg: true, heartRate: true, profile: true },
      {
        ...pulsebitOptions("HHM4"),
        source: pulsebitSource,
        bytes: pulsebitRecording(),
        batchSamples: 4,
      },
    ),
  }).device("ecg");
  try {
    await d.start({});
    const p = await d.getProfile();
    assert.equal(p.data.profile.model, "HHM4");
    assert.equal(p.data.profile.sdkModelId, 76);
    let seen = [];
    for await (const r of d.stream("ecg")) seen.push(...r.data.ecg.values);
    assert.deepEqual(seen, pulsebitCounts);
    const hr = await d.getHeartRate();
    assert.deepEqual(
      [...hr.data.heartRate.values],
      pulsebitHeartRates.slice(0, 4),
    );
    assert.equal(hr.raw.kind, "pulsebit-heart-rate");
    assert.equal(hr.raw.source.targetUserId, "fixture-owner");
    assert.equal(d.api.connection().metadata().model, "HHM4");
    assert.equal((await d.getSleep()).status, "unsupported");
  } finally {
    await d.disconnect();
  }
});
test("definition snapshots source/options/bytes and rejects ambiguous setup", async () => {
  const bytes = pulsebitRecording(),
    options = { ...pulsebitOptions(), source: { ...pulsebitSource }, bytes },
    definition = viatomPulsebitRecordingDevice(
      { ecg: true, profile: true },
      options,
    );
  bytes.fill(0);
  options.model = "HHM4";
  options.source.targetUserId = "wrong";
  const d = createHealthApi({ ecg: definition }).device("ecg");
  try {
    await d.start({});
    const r = await d.getEcg();
    assert.deepEqual([...r.data.ecg.values], pulsebitCounts);
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    assert.equal((await d.getProfile()).data.profile.model, "Pulsebit");
  } finally {
    await d.disconnect();
  }
  for (const mapping of [{}, { ecg: false }, { sleep: true }])
    assert.throws(
      () =>
        viatomPulsebitRecordingDevice(mapping, {
          ...pulsebitOptions(),
          source: pulsebitSource,
          bytes: pulsebitRecording(),
        }),
      code("input"),
    );
  assert.throws(
    () =>
      viatomPulsebitRecordingDevice(
        { ecg: true },
        {
          ...pulsebitOptions(),
          source: pulsebitSource,
          bytes: pulsebitRecording(),
          open: () => pulsebitRecording(),
        },
      ),
    code("input"),
  );
});

test("disconnect aborts a late byte provider before parsing or exposing a reader", async () => {
  let resolve, signal;
  const d = createHealthApi({
    ecg: viatomPulsebitRecordingDevice(
      { ecg: true },
      {
        ...pulsebitOptions(),
        source: pulsebitSource,
        open: (s) => {
          signal = s;
          return new Promise((r) => (resolve = r));
        },
      },
    ),
  }).device("ecg");
  const started = d.start(),
    rejected = assert.rejects(started, (e) =>
      ["closed", "aborted"].includes(e.code),
    );
  await new Promise((r) => setImmediate(r));
  const closed = d.disconnect();
  assert.equal(signal.aborted, true);
  resolve(pulsebitRecording());
  await closed;
  await rejected;
  assert.throws(() => d.api.connection());
});
