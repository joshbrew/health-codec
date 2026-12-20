import test from "node:test";
import assert from "node:assert/strict";
import {
  connectPhilipsReports,
  philipsReportsDevice,
  philipsVentilatorSettingCodes,
  createPhilipsCard,
} from "../dist/files/philips-pap.js";
import { createHealthApi } from "../dist/api/index.js";
import { prs1Source as source, joinPrs1 } from "./fixtures/philips-prs1.mjs";
import {
  ventilatorReportVectors as vectors,
  ventilatorReportBytes as bytes,
  ventilatorHumidity,
  ventilatorHumidityTruth,
  ventilatorScalars,
} from "./fixtures/philips-ventilator-reports.mjs";
const signal = () => new AbortController().signal;
const tick = () => new Promise((r) => setTimeout(r, 0));
const connect = (name = "f3v6", more = {}) =>
  connectPhilipsReports(
    "summary",
    vectors[name].profile,
    undefined,
    { source, open: () => ({ input: bytes(name) }), ...more },
    signal(),
  );
async function first(name = "f3v6", more = {}) {
  const c = connect(name, more);
  try {
    await c.ready;
    return await c.read();
  } finally {
    await c.close();
  }
}
const settings = (r) =>
  r.report.records.find(
    (x) => x.kind === "settings" || (x.kind === "equipment-on" && x.settings),
  ).settings;
const value = (s, code, index = 0) => s.entries[s.byCode[code][index]].value;
const bad = new Set([
  "short0",
  "short3",
  "unknown0",
  "unknown3",
  "oddTail6",
  "overrun6",
  "shortBackup6",
  "shortHumidity6",
  "emptyKnown6",
  "shortAlarm6",
  "duplicateMap6",
  "shortFloor6",
]);

test("all66 independent F3 vectors preserve selected headers,native bytes,raw record views and original ownership", async () => {
  for (const [name, v] of Object.entries(vectors)) {
    if (bad.has(name)) continue;
    const r = await first(name);
    assert.equal(r.chunk.header.family, 3);
    assert.equal(r.chunk.header.familyVersion, v.familyVersion);
    assert.equal(r.chunk.integrity.calculated, v.crc);
    assert.deepEqual(r.chunk.raw, bytes(name));
    assert.equal(r.source.targetUserId, source.targetUserId);
    assert.equal(r.source.deviceId, source.deviceId);
    assert.deepEqual(
      r.report.records.map((x) => x.code),
      v.codes,
    );
    for (const [i, rec] of r.report.records.entries()) {
      assert.equal(Buffer.from(rec.data).toString("hex"), v.recordHex[i]);
      assert.equal(rec.raw.buffer, r.chunk.raw.buffer);
      assert.equal(rec.data.buffer, r.chunk.raw.buffer);
      assert.equal(rec.headerPairIndex === null, v.familyVersion !== 6);
    }
  }
});
test("F3V0 inserted prefix and code-relative settings offsets preserve complete16bit pressure words", async () => {
  for (const fv of [0, 3]) {
    const r = await first("f3v" + fv),
      s = settings(r),
      prefix = fv === 0 ? 1 : 0;
    assert.equal(s.raw.length, fv === 0 ? 25 : 27);
    assert.equal(s.insertedPrefixByte, fv === 0 ? 1 : null);
    assert.equal(s.mode.baseDigital, s.raw[1 + prefix]);
    assert.equal(s.mode.modifierDigital, s.raw[2 + prefix]);
    assert.equal(s.mode.mode, "spontaneous-timed-avaps");
    assert.deepEqual(
      [
        s.pressure.epapSlot.digital,
        s.pressure.ipapMinimumSlot.digital,
        s.pressure.ipapMaximumSlot.digital,
      ],
      [130, 190, 300],
    );
    assert.equal(s.pressure.ipapMaximumSlot.value, 30);
    assert.equal(s.pressure.ipapMaximumSlot.gain, 0.1);
    assert.equal(s.pressure.derivedSupport, null);
    assert.equal(s.ramp.minutes, 15);
    assert.equal(s.ramp.pressure.digital, 60);
    assert.equal(s.ramp.highByteCandidate, 0x7e);
    assert.equal(s.ramp.combinedWordCandidate, 60 + 0x7e * 256);
    assert.equal(s.fieldOffsets.length, fv === 0 ? 23 : 25);
    assert.deepEqual(s.uninterpretedOffsets, fv === 0 ? [1, 17] : [0, 16]);
  }
});
test("all selected16bit pressure boundaries stay unsigned and unclamped in both older profiles", async () => {
  for (const fv of [0, 3])
    for (const word of [0, 1, 255, 256, 32767, 32768, 65535]) {
      const s = settings(await first("word" + fv + "-" + word));
      for (const p of Object.values(s.pressure).filter(Boolean)) {
        assert.equal(p.digital, word);
        assert.equal(p.value, word * 0.1);
      }
    }
});
test("twenty native base/modifier pairs resolve only confirmed therapy/Flex combinations", async () => {
  const known = new Map([
    ["0-0", ["cpap", "none"]],
    ["1-0", ["spontaneous", "rise-time"]],
    ["2-0", ["spontaneous-timed", "rise-time"]],
    ["1-1", ["spontaneous", "bi-flex"]],
    ["2-2", ["spontaneous-timed-avaps", "rise-time"]],
    ["4-2", ["pressure-control-avaps", "rise-time"]],
  ]);
  for (const base of [0, 1, 2, 4, 255])
    for (const modifier of [0, 1, 2, 255]) {
      const s = settings(await first("mode-" + base + "-" + modifier)),
        e = known.get(base + "-" + modifier) ?? [null, null];
      assert.equal(s.mode.mode, e[0]);
      assert.equal(s.mode.flexMode, e[1]);
      assert.equal(s.mode.baseDigital, base);
      assert.equal(s.mode.modifierDigital, modifier);
    }
});
test("fixed AVAPS,backup,Flex and version-specific alarm/menu meanings stay raw and context aware", async () => {
  const a = settings(await first("f3v0")),
    b = settings(await first("f3v3"));
  assert.equal(a.tidalVolume.digital, 47);
  assert.equal(a.tidalVolume.value, 470);
  assert.equal(a.backup.mode, "fixed");
  assert.equal(a.backup.rateBpm, 10);
  assert.equal(a.backup.timedInspirationSeconds, 1.6);
  assert.equal(a.flex.selectedLevel, 3);
  assert.equal(a.flex.locked, true);
  assert.equal(a.flex.levelsAgree, false);
  assert.equal(a.menu, null);
  assert.equal(a.alarms.interpretation, "f3v0-alarms");
  assert.equal(a.alarms.apneaSeconds, 30);
  assert.equal(a.alarms.disconnectSeconds, 15);
  assert.equal(a.alarms.thirdDigital, 17);
  assert.equal(a.alarms.lowMinuteVentilationUnit, null);
  assert.equal(b.alarms.interpretation, "unresolved");
  assert.equal(b.alarms.apneaSeconds, null);
  assert.equal(b.alarms.disconnectSeconds, null);
  assert.deepEqual([...b.alarms.raw], [0xe1, 0xe2, 0xe3]);
  assert.equal(b.menu.resistanceLevel, 1);
  assert.equal(b.menu.resistanceLocked, true);
  assert.equal(b.menu.tubingLocked, true);
  assert.equal(b.menu.diameterMillimeters, 15);
  const cpap = settings(await first("mode-0-0"));
  assert.equal(cpap.tidalVolume.value, null);
  assert.equal(cpap.backup.mode, null);
  assert.equal(cpap.backup.rateDigital, 10);
  assert.equal(cpap.backup.rateBpm, null);
});
test("all65536 F3V3 humidity byte pairs retain custom bit layout and native ambiguity without source repairs", async () => {
  const input = ventilatorHumidity(),
    truth = ventilatorHumidityTruth(),
    c = connect("f3v3", { open: () => ({ input }), maxSettings: 16384 });
  let chunks = 0,
    rows = 0;
  try {
    await c.ready;
    while (true) {
      const r = await c.read();
      chunks++;
      for (const rec of r.report.records) {
        const h = rec.settings.humidifier,
          t = truth.subarray(rows * 13, rows * 13 + 13),
          m =
            h.mode === null
              ? 255
              : h.mode === "fixed"
                ? 0
                : h.mode === "adaptive"
                  ? 1
                  : 2;
        assert.deepEqual(
          [
            h.humidityLevel,
            h.tubeHumidityLevelCandidate,
            h.tubeTemperatureLevel,
            +h.expectedBit40,
            h.unexpectedBits,
            +h.classicBit,
            +h.adaptiveBit,
            +h.tubePresentBit,
            h.noDataBits,
            +h.modeConflict,
            m,
            h.activeHumidityLevel ?? 255,
            +h.outsideExpectedRange,
          ],
          [...t],
        );
        assert.deepEqual([...h.raw], [Math.floor(rows / 256), rows % 256]);
        assert.equal(h.raw.buffer, r.chunk.raw.buffer);
        rows++;
      }
      if (r.done) break;
    }
  } finally {
    await c.close();
  }
  assert.equal(chunks, 128);
  assert.equal(rows, 65536);
});
test("older summary times assign absolute reported words,never sum them as deltas", async () => {
  for (const fv of [0, 3]) {
    const b = (await first("f3v" + fv)).report,
      t = b.timeline;
    assert.equal(t.clock, "native-chunk-reported-relative-seconds");
    assert.equal(t.knownDeltaSumSeconds, null);
    assert.equal(t.reportedLastWord16, 121);
    assert.equal(t.reportedEndSeconds, 121);
    assert.deepEqual(
      b.records.slice(1).map((x) => x.relativeSeconds),
      [59, 120, 121],
    );
    for (const rec of b.records.slice(1))
      assert.equal(rec.deltaSeconds, undefined);
    assert.equal(t.verifiedSessionDurationSeconds, null);
  }
});
test("tentative third timestamp byte and backwards low words fence unresolved clocks without guessing24bit time or wrap repair", async () => {
  for (const fv of [0, 3]) {
    const u = (await first("upper" + fv)).report;
    assert.equal(u.records[1].reportedWord16, 2);
    assert.equal(u.records[1].thirdByte, 1);
    assert.equal(u.records[1].word24Candidate, 65538);
    assert.equal(u.records[1].relativeSeconds, null);
    assert.equal(u.records[2].relativeSeconds, null);
    assert.equal(u.timeline.reportedEndSeconds, null);
    assert.equal(u.timeline.reportedLastWord16, 3);
    assert.deepEqual(u.timeline.unresolvedRecordIndices, [1]);
    const r = (await first("reverse" + fv)).report;
    assert.equal(r.records[1].relativeSeconds, 65535);
    assert.equal(r.records[2].nonMonotonic, true);
    assert.equal(r.records[2].relativeSeconds, null);
    assert.deepEqual(r.timeline.unresolvedRecordIndices, [2]);
  }
});
test("F3V6 active tags have their own complete typed pressure/backup/volume/Flex/tubing meanings", async () => {
  const r = await first(),
    s = settings(r);
  assert.equal(Object.keys(philipsVentilatorSettingCodes).length, 20);
  assert.equal(s.entries.length, 21);
  assert.equal(r.report.settingsEntries, 25);
  assert.equal(s.mode.interpretation.mode, "spontaneous-timed-avaps");
  assert.equal(value(s, 3).pressure.digital, 49);
  assert.equal(value(s, 3).pressure.gain, 0.125);
  assert.equal(value(s, 9).pressure.value, 30);
  assert.equal(value(s, 0x19).value, 470);
  assert.equal(value(s, 0x19).gain, 10);
  assert.equal(value(s, 0x1e).mode, "fixed");
  assert.equal(value(s, 0x1e).rateBpm, 12);
  assert.equal(value(s, 0x1e).timedInspirationSeconds, 1.6);
  assert.equal(value(s, 0x2e).contextMode, "rise-time");
  assert.equal(value(s, 0x39).name, "tubingLock");
  assert.equal(value(s, 2).kind, "opaque");
  assert.equal(value(s, 0x3b).heated, true);
  assert.equal(value(s, 0x35).humidifier.mode, "heated-tube");
});
test("all256 V6 pressure/tidal/backup/Flex scalar bytes preserve digital values,source gains and unmodified ranges", async () => {
  const c = connect("f3v6", { open: () => ({ input: ventilatorScalars() }) });
  try {
    await c.ready;
    const r = await c.read();
    assert.equal(r.report.records.length, 256);
    for (const [i, rec] of r.report.records.entries()) {
      const s = rec.settings;
      for (const code of [3, 4, 7, 8, 9]) {
        assert.equal(value(s, code).pressure.digital, i);
        assert.equal(value(s, code).pressure.value, i / 8);
      }
      assert.equal(value(s, 0x19).value, i * 10);
      assert.equal(value(s, 0x1e).rateBpm, i);
      assert.equal(value(s, 0x1e).timedInspirationSeconds, i / 10);
      assert.equal(
        value(s, 0x1e).outsideExpectedRange,
        i < 9 || i > 15 || i < 8 || i > 20,
      );
      assert.equal(value(s, 0x2e).digital, i);
    }
  } finally {
    await c.close();
  }
});
test("duplicate/absent/conflicting mode declarations and order preserve every entry without cross-setting pressure derivation", async () => {
  const d = settings(await first("duplicate6"));
  assert.equal(d.mode.base.state, "repeated-identical");
  assert.equal(d.mode.modifier.state, "repeated-identical");
  assert.deepEqual(d.byCode[4], [4, 5]);
  assert.deepEqual(d.duplicateCodes, [0, 1, 4]);
  const c = settings(await first("conflict6"));
  assert.equal(c.mode.base.state, "conflicting");
  assert.equal(c.mode.interpretation.mode, null);
  assert.equal(value(c, 0x2e).contextMode, null);
  assert.equal(value(c, 0x2f).enabled, null);
  const a = settings(await first("absent6"));
  assert.equal(a.mode.base.state, "absent");
  assert.equal(a.mode.interpretation.mode, null);
  const o = settings(await first("order6"));
  assert.equal(value(o, 0x2e).contextMode, null);
  assert.equal(value(o, 0x2e, 1).contextMode, "rise-time");
  assert.equal(o.mode.interpretation.mode, "spontaneous-timed-avaps");
});
test("V6 alarm TLVs keep optional code3,unknown fields/duplicates and different apnea/disconnect contracts", async () => {
  const a = (await first()).report.records.find(
    (x) => x.kind === "alarms",
  ).alarms;
  assert.deepEqual(
    a.entries.map((x) => x.value.seconds ?? null),
    [20, null, 0, null],
  );
  assert.equal(a.entries[3].value.kind, "opaque");
  assert.equal(a.entries[3].value.knownCode, true);
  const u = (await first("unknownAlarm6")).report.records.find(
    (x) => x.kind === "alarms",
  ).alarms;
  assert.equal(u.entries[0].value.seconds, null);
  assert.equal(u.entries[0].value.outsideExpectedRange, true);
  assert.equal(u.entries[1].value.knownCode, false);
  assert.deepEqual(u.duplicateCodes, [0]);
  assert.equal(u.entries[3].value.seconds, 10);
  assert.deepEqual([...u.entries[3].extension], [99]);
});
test("V6 unknown sized records fence later deltas while source pressure/patient statistics remain opaque and untimed", async () => {
  const b = (await first()).report;
  assert.equal(b.timeline.knownDeltaSumSeconds, 125);
  for (const r of b.records.filter((x) => [6, 7, 8, 10].includes(x.code))) {
    assert.equal(r.kind, "opaque");
    assert.equal(r.timeEffect, "none-in-reference");
    assert.equal(r.pressure, undefined);
  }
  for (const name of ["unknown6", "inactive9", "inactive11"]) {
    const b = (await first(name)).report;
    assert.equal(b.timeline.relativeOffsetsComplete, false);
    assert.equal(b.records.at(-1).relativeSeconds, null);
    assert.equal(b.timeline.knownDeltaSumSeconds, 125);
  }
});
test("fixed inactive/truncated records and mapped minima/aggregate floor/nested tails reject without adjacent reads", async () => {
  for (const fv of [0, 3]) {
    await assert.rejects(first("short" + fv), { code: "truncated" });
    await assert.rejects(first("unknown" + fv), { code: "unsupported" });
  }
  for (const name of [
    "shortBackup6",
    "shortHumidity6",
    "emptyKnown6",
    "shortAlarm6",
    "shortFloor6",
  ])
    await assert.rejects(first(name), { code: "format" });
  for (const name of ["oddTail6", "overrun6"])
    await assert.rejects(first(name), { code: "truncated" });
  await assert.rejects(first("duplicateMap6"), { code: "unsupported" });
  assert.equal(settings(await first("emptySettings6")).entries.length, 0);
});
test("actual suffix bytes and per-chunk map changes survive without stale widths or inferred rate defaults", async () => {
  const c = connect("f3v6", {
    open: () => ({ input: joinPrs1(bytes("f3v6"), bytes("maskSuffix6")) }),
  });
  try {
    await c.ready;
    const a = await c.read(),
      b = await c.read();
    assert.equal(
      a.report.records.find((x) => x.code === 4).extension.length,
      0,
    );
    assert.deepEqual(
      [...b.report.records.find((x) => x.code === 4).extension],
      [0xaa, 0xbb],
    );
  } finally {
    await c.close();
  }
  const s = settings(await first("suffix6"));
  assert.deepEqual([...s.entries[0].extension], [255]);
  assert.equal(value(s, 0x1e).mode, null);
  assert.equal(value(s, 0x1e).rateBpm, null);
});
test("exact family/version/kind and field/entry budgets reject before host opening or decoded exposure", async () => {
  let opens = 0;
  const o = {
    source,
    open: () => {
      opens++;
      return { input: bytes("f3v6") };
    },
  };
  for (const profile of ["f3v0", "f3v3", "f3v6"])
    assert.throws(() => philipsReportsDevice("compliance", profile, o), {
      code: "unsupported",
    });
  assert.throws(
    () =>
      philipsReportsDevice("summary", "f3v6", {
        ...o,
        expected: { family: 5 },
      }),
    { code: "input" },
  );
  assert.equal(opens, 0);
  await assert.rejects(first("f3v0", { maxSettings: 22 }), {
    code: "capacity",
  });
  await assert.rejects(first("f3v3", { maxSettings: 24 }), {
    code: "capacity",
  });
  await assert.rejects(first("f3v6", { maxSettings: 24 }), {
    code: "capacity",
  });
  await assert.rejects(first("f3v6", { maxRecords: 1 }), { code: "capacity" });
});
test("header-only readiness and demanded CRC preserve no-prefetch acquisition and original close receipt", async () => {
  const input = joinPrs1(bytes("f3v6"), bytes("f3v6")),
    reads = [];
  let closes = 0;
  const c = connect("f3v6", {
    open: () => ({
      input: {
        size: input.length,
        read: async (at, n) => {
          reads.push([at, n]);
          return input.slice(at, at + n);
        },
      },
      close: () => {
        closes++;
      },
    }),
  });
  try {
    await c.ready;
    assert.equal(
      reads.reduce((a, [, n]) => a + n, 0),
      vectors.f3v6.headerBytes,
    );
    await c.read();
    const count = reads.length;
    await tick();
    assert.equal(reads.length, count);
    assert.equal(c.metadata().verifiedChunks, 1);
  } finally {
    await c.close();
  }
  assert.equal(closes, 1);
  const bad = bytes("f3v6");
  bad[bad.length - 1] ^= 1;
  await assert.rejects(first("f3v6", { open: () => ({ input: bad }) }), {
    code: "format",
  });
});
test("generic profile/native/card use one canonical report cursor and source/path lease", async () => {
  const input = bytes("f3v3"),
    path = "P0/00000010.001",
    card = createPhilipsCard(
      [{ path, size: input.length, open: () => ({ input }) }],
      { source },
    ),
    d = createHealthApi({
      vent: card.reportsDevice(path, "summary", "f3v3"),
    }).device("vent");
  await d.start(undefined);
  try {
    await assert.rejects(card.inspect(path));
    assert.equal(d.api.connection().metadata().firstHeader.family, 3);
    const r = await d.getProfile();
    assert.equal(r.status, "ok");
    assert.equal(r.data.profile.profile, "f3v3");
    assert.equal(r.raw.source.targetUserId, source.targetUserId);
    assert.equal(r.data.profile.timeline.knownDeltaSumSeconds, null);
    assert.equal((await d.getProfile()).status, "source-error");
  } finally {
    await d.disconnect();
  }
  await card.inspect(path);
});
test("empty fixed bodies and empty file have finite explicit results without synthetic times/settings", async () => {
  for (const fv of [0, 3]) {
    const b = (await first("empty" + fv)).report;
    assert.deepEqual(b.records, []);
    assert.equal(b.timeline.reportedLastWord16, null);
    assert.equal(b.timeline.reportedEndSeconds, null);
  }
  const r = await first("f3v6", { open: () => ({ input: new Uint8Array() }) });
  assert.equal(r.report, null);
  assert.equal(r.done, true);
});
test("abort during an awaited F3 body read cannot publish late absolute-clock or tagged data", async () => {
  const input = bytes("f3v3"),
    ac = new AbortController();
  let release,
    entered,
    closes = 0;
  const started = new Promise((r) => {
    entered = r;
  });
  const c = connectPhilipsReports(
    "summary",
    "f3v3",
    undefined,
    {
      source,
      open: () => ({
        input: {
          size: input.length,
          read: async (at, n) => {
            if (at >= vectors.f3v3.headerBytes) {
              entered();
              await new Promise((r) => {
                release = r;
              });
            }
            return input.slice(at, at + n);
          },
        },
        close: () => {
          closes++;
        },
      }),
    },
    ac.signal,
  );
  await c.ready;
  const read = c.read();
  await started;
  ac.abort();
  release();
  await assert.rejects(read);
  await c.close();
  assert.equal(closes, 1);
});
