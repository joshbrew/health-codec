import test from "node:test";
import assert from "node:assert/strict";
import {
  connectPhilipsReports,
  philipsReportsDevice,
  philipsReportProfiles,
  philipsAsvSettingCodes,
  createPhilipsCard,
} from "../dist/files/philips-pap.js";
import { createHealthApi } from "../dist/api/index.js";
import { prs1Source as source, joinPrs1 } from "./fixtures/philips-prs1.mjs";
import {
  asvBytes as bytes,
  asvVectors as vectors,
  asvScalars,
  asvReference,
} from "./fixtures/philips-asv-reports.mjs";
const signal = () => new AbortController().signal;
function connect(name = "f5v3", more = {}) {
  return connectPhilipsReports(
    "summary",
    vectors[name].profile,
    undefined,
    { source, open: () => ({ input: bytes(name) }), ...more },
    signal(),
  );
}
async function first(name = "f5v3", more = {}) {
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
const value = (s, code) => s.entries[s.byCode[code][0]].value;
const error = (kind) => (e) => e?.code === kind;

test("four exact ASV summary profiles retain native framing,CRC,source and zero-copy raw views", async () => {
  for (let fv = 0; fv < 4; fv++) {
    const name = "f5v" + fv,
      r = await first(name),
      v = vectors[name];
    assert.equal(r.chunk.header.family, 5);
    assert.equal(r.chunk.header.familyVersion, fv);
    assert.equal(r.chunk.header.fileVersion, fv === 3 ? 3 : 2);
    assert.equal(r.report.profile, name);
    assert.equal(r.chunk.integrity.calculated, v.crc);
    assert.deepEqual(r.chunk.raw, bytes(name));
    assert.equal(r.source.targetUserId, source.targetUserId);
    assert.equal(r.source.deviceId, source.deviceId);
    assert.deepEqual(
      r.report.records.map((x) => x.code),
      v.codes,
    );
    for (const [i, record] of r.report.records.entries()) {
      assert.equal(Buffer.from(record.data).toString("hex"), v.recordHex[i]);
      assert.equal(record.raw.buffer, r.chunk.raw.buffer);
      assert.equal(record.data.buffer, r.chunk.raw.buffer);
      assert.equal(record.headerPairIndex === null, fv !== 3);
    }
    assert.equal(r.report.timeline.verifiedSessionDurationSeconds, null);
    assert.equal(r.done, true);
  }
});
test("older code-relative settings offsets exclude the record code and every field stays inside its body", async () => {
  for (let fv = 0; fv < 3; fv++) {
    const r = await first("f5v" + fv),
      s = settings(r),
      gain = fv === 2 ? 0.125 : 0.1;
    assert.equal(s.raw.length, fv === 0 ? 18 : 19);
    assert.equal(s.raw[0], 0x71);
    assert.deepEqual(
      s.fieldOffsets,
      Array.from({ length: s.raw.length - 1 }, (_, i) => i + 1),
    );
    assert.deepEqual(s.uninterpretedOffsets, [0]);
    assert.equal(s.mode.mode, null);
    assert.equal(s.mode.digital, null);
    assert.equal(s.mode.format, "asv");
    for (const [key, digital] of Object.entries({
      maximumPressure: 240,
      epapMinimum: 49,
      epapMaximum: 121,
      supportMinimum: 19,
      supportMaximum: 81,
    })) {
      assert.equal(s.pressure[key].digital, digital);
      assert.equal(s.pressure[key].gain, gain);
      assert.equal(s.pressure[key].value, digital * gain);
    }
    assert.equal(s.pressure.inferredIpapMinimum, null);
    assert.equal(s.pressure.inferredIpapMaximum, null);
    assert.equal(s.ramp.minutes, 15);
    assert.equal(s.ramp.pressure.digital, 47);
    assert.equal(s.menu.resistanceByte, 0x5b);
    assert.equal(s.menu.controlByte, 0x41);
    assert.equal(s.menu.resistanceLevel, 3);
    assert.equal(s.menu.hoseDiameterMillimeters, 15);
    assert.equal(s.menu.tubingLocked, true);
    assert.equal(s.menu.autoOn, true);
    assert.equal(s.menu.optionalScreens, true);
    assert.equal(s.humidifier.raw[0], fv === 0 ? 0x85 : 0x94);
    assert.equal(s.humidifier.raw.length, fv === 0 ? 1 : 2);
    assert.equal(r.report.settingsEntries, fv === 0 ? 17 : 18);
  }
});
test("backup rate,inspiration and sparse alarm units are typed without defaults or unit invention", async () => {
  for (let fv = 0; fv < 3; fv++) {
    const s = settings(await first("f5v" + fv));
    assert.equal(s.backup.mode, "fixed");
    assert.equal(s.backup.rateBpm, 12);
    assert.equal(s.backup.timedInspirationSeconds, 17 * 0.1);
    assert.equal(s.backup.fixedValuesOutsideExpectedRange, false);
    assert.deepEqual(
      s.alarms.map((x) => x.digital),
      [1, 80, 2],
    );
    assert.deepEqual(
      s.alarms.map((x) => x.seconds),
      [10, null, 60],
    );
    assert.equal(s.alarms[1].kind, "low-minute-ventilation-alarm");
    assert.equal(s.alarms[1].outsideExpectedRange, false);
  }
});
test("all768 older scalar rows preserve every raw Flex/pressure/rate byte and no reference forced-valid or level2 repair", async () => {
  for (let fv = 0; fv < 3; fv++) {
    const c = connectPhilipsReports(
      "summary",
      "f5v" + fv,
      undefined,
      { source, open: () => ({ input: asvScalars(fv) }), maxSettings: 8192 },
      signal(),
    );
    try {
      await c.ready;
      const r = await c.read();
      assert.equal(r.report.records.length, 256);
      for (const [i, record] of r.report.records.entries()) {
        const s = record.settings,
          t = asvReference.scalars[fv][i],
          f = s.flex;
        assert.equal(f.digital, i);
        assert.equal(f.validBit, t.valid);
        assert.equal(f.lockBit, t.locked);
        assert.equal(f.riseTimeBit, t.rise);
        assert.equal(f.level, t.level);
        assert.equal(f.reservedBits, t.reserved);
        assert.equal(f.referenceAmbiguous, t.ambiguous);
        assert.equal(f.mode, t.mode);
        assert.ok(
          Math.abs(s.pressure.maximumPressure.value - t.pressure) < 1e-12,
        );
        assert.equal(s.pressure.supportMinimum.digital, i);
        assert.equal(s.pressure.supportMaximum.digital, i);
        assert.equal(s.backup.rateDigital, i);
        assert.equal(s.backup.inspirationDigital, i);
        assert.equal(s.backup.fixedValuesOutsideExpectedRange, i < 5 || i > 29);
      }
    } finally {
      await c.close();
    }
  }
});
test("older delta,humidifier,clock and clear records preserve exact sums and explicit timing barriers", async () => {
  for (let fv = 0; fv < 3; fv++) {
    const r = await first("f5v" + fv);
    assert.equal(r.report.timeline.knownDeltaSumSeconds, 65659 + (fv ? 2 : 0));
    assert.equal(r.report.timeline.relativeOffsetsComplete, true);
    assert.equal(r.report.records[1].humidifier, null); // Tentative mask-on fields remain extension.
    if (!fv) assert.equal(r.report.records.at(-1).humidifier.raw[0], 0x83);
    else assert.equal(r.report.records.at(-2).humidifier.raw[0], 0xb3);
    const clock = await first("clock" + fv);
    assert.equal(clock.report.records[0].timestampWord, 0xffffffff);
    assert.equal(clock.report.records[1].relativeSeconds, null);
    assert.equal(clock.report.timeline.knownDeltaSumSeconds, 1);
    assert.deepEqual(clock.report.timeline.unknownRecordIndices, [0]);
    assert.equal(
      (await first("clear" + fv)).report.records[0].kind,
      "clear-candidate",
    );
  }
});
test("fixed unknown/zero-width inactive records stop and short equipment-on bodies never borrow following bytes", async () => {
  for (let fv = 0; fv < 3; fv++) {
    await assert.rejects(first("unknown" + fv), error("unsupported"));
    await assert.rejects(first("short" + fv), error("truncated"));
  }
});
test("all16 active V3 setting tags plus unknown TLVs preserve native ASV semantics and extensions", async () => {
  const r = await first(),
    s = settings(r);
  assert.equal(s.layout, "tlv");
  assert.equal(s.entries.length, 17);
  assert.equal(Object.keys(philipsAsvSettingCodes).length, 16);
  assert.equal(s.mode.mode, "asv");
  assert.equal(s.mode.state, "single");
  const p = value(s, 10);
  assert.equal(p.kind, "asv-pressure");
  assert.equal(p.maximumPressure.value, 30);
  assert.equal(p.supportMaximum.value, 10.125);
  assert.equal(p.inferredIpapMinimum, null);
  assert.equal(p.inferredIpapMaximum, null);
  assert.equal(value(s, 20).mode, "fixed");
  assert.equal(value(s, 0x2d).pressure.gain, 0.125);
  assert.equal(value(s, 0x2e).mode, "rise-time");
  assert.equal(value(s, 0x2e).level, 6);
  assert.equal(value(s, 0x3d).name, "autoOn");
  assert.equal(value(s, 0x3d).enabled, true);
  for (const code of [1, 0x2f, 0x39])
    assert.equal(value(s, code).kind, "opaque");
  assert.equal(value(s, 0x70).knownCode, false);
  assert.equal(value(s, 0x3b).diameterMillimeters, 15);
  assert.equal(value(s, 0x3b).heated, true);
  assert.equal(value(s, 0x35).humidifier.mode, "heated-tube");
  const suffix = settings(await first("suffix3"));
  assert.deepEqual(suffix.entries[0].extension, Uint8Array.of(0xee));
});
test("V3 native alarm TLVs retain ordering,unknown tags,duplicate selections and unknown codes", async () => {
  const r = await first(),
    a = r.report.records.find((x) => x.kind === "alarms").alarms;
  assert.deepEqual(
    a.entries.map((x) => x.value.seconds),
    [40, null, 60],
  );
  assert.equal(r.report.settingsEntries, 20);
  const other = (await first("unknownAlarm3")).report.records.find(
    (x) => x.kind === "alarms",
  ).alarms;
  assert.equal(other.entries[0].value.kind, "opaque");
  assert.deepEqual(other.duplicateCodes, [2]);
  assert.deepEqual(other.byCode[2], [1, 2]);
  assert.equal(other.entries[1].value.seconds, null);
  assert.equal(other.entries[1].value.outsideExpectedRange, true);
  assert.deepEqual(other.entries[2].extension, Uint8Array.of(99));
});
test("V3 duplicates,unknown/absent mode and unrecognized flag bytes never become a last-wins config", async () => {
  const s = settings(await first("duplicates3"));
  assert.equal(s.mode.state, "repeated-identical");
  assert.deepEqual(s.duplicateCodes, [0, 10]);
  assert.deepEqual(s.byCode[10], [2, 3]);
  const conflict = settings(await first("conflict3"));
  assert.equal(conflict.mode.state, "conflicting");
  assert.equal(conflict.mode.mode, null);
  assert.equal(value(conflict, 0x3d).enabled, null);
  const absent = settings(await first("absentMode3"));
  assert.equal(absent.mode.state, "absent");
  assert.equal(value(absent, 20).mode, null);
  assert.equal(value(absent, 20).rateBpm, null);
});
test("V3 native statistics are opaque without advancing time;unknown records and inactive code7 fence later offsets", async () => {
  const r = await first();
  assert.equal(r.report.timeline.knownDeltaSumSeconds, 125);
  assert.equal(r.report.timeline.relativeOffsetsComplete, true);
  for (const x of r.report.records.filter(
    (x) => x.code === 5 || x.code === 6,
  )) {
    assert.equal(x.kind, "opaque");
    assert.equal(x.timeEffect, "none-in-reference");
  }
  for (const name of ["unknown3", "inactive7"]) {
    const b = (await first(name)).report;
    assert.equal(b.timeline.relativeOffsetsComplete, false);
    assert.equal(b.records.at(-1).relativeSeconds, null);
    assert.equal(b.timeline.knownDeltaSumSeconds, 125);
  }
});
test("V3 strict known minima,nested tails,overruns,duplicate maps and total source body floor reject malformed input", async () => {
  for (const name of [
    "shortPressure3",
    "shortBackup3",
    "shortFlex3",
    "emptyKnown3",
    "shortAlarm3",
    "small3",
  ])
    await assert.rejects(first(name), error("format"));
  for (const name of ["oddTail3", "overrun3"])
    await assert.rejects(first(name), error("truncated"));
  await assert.rejects(first("duplicateMap3"), error("unsupported"));
  assert.equal(settings(await first("emptySettings3")).entries.length, 0);
});
test("per-chunk header maps and actual suffixes are rebuilt without stale widths", async () => {
  const input = joinPrs1(bytes("f5v3"), bytes("maskSuffix3"));
  const c = connect("f5v3", { open: () => ({ input }) });
  try {
    await c.ready;
    const a = await c.read(),
      b = await c.read();
    assert.equal(
      a.report.records.find((x) => x.code === 3).extension.length,
      0,
    );
    assert.deepEqual(
      b.report.records.find((x) => x.code === 3).extension,
      Uint8Array.of(0xaa, 0xbb),
    );
    assert.equal(b.done, true);
  } finally {
    await c.close();
  }
});
test("settings budgets count all fixed bytes and tagged/alarm entries before exposure", async () => {
  await assert.rejects(first("f5v0", { maxSettings: 16 }), error("capacity"));
  await assert.rejects(first("f5v2", { maxSettings: 17 }), error("capacity"));
  await assert.rejects(first("f5v3", { maxSettings: 19 }), error("capacity"));
  await first("f5v3", { maxSettings: 20 });
  await assert.rejects(first("f5v3", { maxRecords: 3 }), error("capacity"));
});
test("setup rejects non-summary ASV kinds and conflicting family/version pins before I/O", () => {
  let opens = 0;
  const o = {
    source,
    open: () => {
      opens++;
      return { input: bytes("f5v3") };
    },
  };
  for (let fv = 0; fv < 4; fv++) {
    assert.throws(
      () =>
        connectPhilipsReports("compliance", "f5v" + fv, undefined, o, signal()),
      error("unsupported"),
    );
    assert.deepEqual(philipsReportProfiles["f5v" + fv].kinds, ["summary"]);
  }
  assert.throws(
    () =>
      connectPhilipsReports(
        "summary",
        "f5v3",
        undefined,
        { ...o, expected: { family: 0 } },
        signal(),
      ),
    error("input"),
  );
  assert.equal(opens, 0);
});
test("header-only readiness remains demand-driven;CRC failures and wrong selected profile cannot produce reports", async () => {
  const bad = bytes("f5v3");
  bad[bad.length - 1] ^= 1;
  const c = connect("f5v3", { open: () => ({ input: bad }) });
  try {
    await c.ready;
    await assert.rejects(c.read(), error("format"));
  } finally {
    await c.close();
  }
  await assert.rejects(
    first("f5v3", { open: () => ({ input: bytes("f5v0") }) }),
    error("format"),
  );
});
test("empty fixed body is a checked empty report;empty file has no synthetic report", async () => {
  for (let fv = 0; fv < 3; fv++)
    assert.deepEqual((await first("empty" + fv)).report.records, []);
  const r = await first("f5v0", { open: () => ({ input: new Uint8Array() }) });
  assert.equal(r.report, null);
  assert.equal(r.done, true);
});
test("generic profile/native/card handles preserve ownership,one cursor and canonical api", async () => {
  const input = bytes("f5v2"),
    card = createPhilipsCard(
      [
        {
          path: "P0/00000010.001",
          size: input.length,
          open: () => ({ input }),
        },
      ],
      { source },
    );
  const api = createHealthApi({
    asv: card.reportsDevice("P0/00000010.001", "summary", "f5v2"),
    v3: philipsReportsDevice("summary", "f5v3", {
      source,
      open: () => ({ input: bytes("f5v3") }),
    }),
  });
  const d = api.device("asv");
  await d.start(undefined);
  try {
    const r = await d.getProfile();
    assert.equal(r.status, "ok");
    assert.equal(r.data.profile.profile, "f5v2");
    assert.equal(r.raw.source.targetUserId, source.targetUserId);
    assert.equal(d.specific, undefined);
    assert.equal((await d.getProfile()).status, "source-error");
  } finally {
    await d.disconnect();
  }
  const v3 = api.device("v3");
  await v3.start(undefined);
  try {
    const native = v3.api.connection();
    assert.equal(native.metadata().firstHeader.family, 5);
    assert.equal((await native.read()).report.profile, "f5v3");
  } finally {
    await v3.disconnect();
  }
});
test("abort and acknowledged close remain within the shared owned operation", async () => {
  const ac = new AbortController();
  let close = 0;
  const c = connectPhilipsReports(
    "summary",
    "f5v3",
    undefined,
    {
      source,
      open: () => ({
        input: bytes("f5v3"),
        close: () => {
          close++;
        },
      }),
    },
    ac.signal,
  );
  await c.ready;
  ac.abort();
  await assert.rejects(c.read());
  await c.close();
  assert.equal(close, 1);
});
