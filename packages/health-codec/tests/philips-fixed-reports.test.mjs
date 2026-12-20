import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  connectPhilipsReports,
  philipsReportsDevice,
  philipsReportProfiles,
  connectPhilipsPrs1,
  createPhilipsCard,
} from "../dist/files/philips-pap.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  prs1Source as source,
  joinPrs1 as join,
} from "./fixtures/philips-prs1.mjs";
import {
  fixedReportVectors as vectors,
  fixedReportBytes as bytes,
  fixedHumidity,
  fixedHumidityTruth,
} from "./fixtures/philips-fixed-reports.mjs";
const signal = () => new AbortController().signal;
const tick = () => new Promise((r) => setTimeout(r, 0));
const connect = (name = "f0v4-summary", more = {}) =>
  connectPhilipsReports(
    vectors[name].reportKind,
    vectors[name].profile,
    undefined,
    { source, open: () => ({ input: bytes(name) }), ...more },
    signal(),
  );
async function first(name = "f0v4-summary", more = {}) {
  const c = connect(name, more);
  try {
    await c.ready;
    return await c.read();
  } finally {
    await c.close();
  }
}
const settings = (r) =>
  r.report.records.find((x) => x.kind === "equipment-on").settings;
test("seven older profile/kind combinations retain exact fixed framing,raw views,actual header versions and host ownership", async () => {
  for (const name of [
    "f0v2-summary",
    "f0v2-compliance",
    "f0v3-summary",
    "f0v3-compliance",
    "f0v4-summary",
    "f0v4-compliance",
    "f0v5-compliance",
  ]) {
    const v = vectors[name],
      r = await first(name);
    assert.equal(r.report.profile, v.profile);
    assert.equal(r.report.format, v.reportKind);
    assert.equal(r.chunk.header.fileVersion, 2);
    assert.equal(r.chunk.header.familyVersion, v.familyVersion);
    assert.deepEqual(
      r.report.records.map((x) => x.code),
      v.codes,
    );
    assert.deepEqual(r.chunk.raw, bytes(name));
    assert.equal(r.source.deviceId, source.deviceId);
    assert.equal(r.source.targetUserId, source.targetUserId);
    assert.equal(r.done, true);
    for (const [at, record] of r.report.records.entries()) {
      assert.equal(record.headerPairIndex, null);
      assert.equal(Buffer.from(record.data).toString("hex"), v.recordHex[at]);
      assert.equal(record.data.buffer, r.chunk.raw.buffer);
      assert.equal(record.raw.buffer, r.chunk.raw.buffer);
    }
    // Source helper indexes include code0:payload[2] is body[1],not body[2].
    assert.equal(r.chunk.payload[0], 0);
    assert.equal(settings(r).mode.digital, r.chunk.payload[2]);
    assert.equal(settings(r).raw[1], r.chunk.payload[2]);
    assert.equal(settings(r).pressureBytes.minimum, r.chunk.payload[3]);
    assert.equal(settings(r).pressureBytes.maximum, r.chunk.payload[4]);
    assert.equal(settings(r).layout, "fixed");
    assert.equal(settings(r).byCode, undefined);
  }
});
test("short V23 compliance settings translate code-relative offsets within the complete body", async () => {
  const r = await first("f0v2-compliance"),
    s = settings(r);
  assert.equal(s.raw.length, 13);
  assert.deepEqual(s.uninterpretedOffsets, [0, 10, 12]);
  assert.equal(s.autoTrialDurationRaw, null);
  assert.equal(s.autoTrialDurationDays, null);
  assert.equal(r.report.records[1].code, 2);
  assert.equal(r.report.records[1].deltaSeconds, 59);
  assert.equal(s.fieldOffsets.length, 10);
  assert.equal(s.fieldOffsets.includes(13), false);
  assert.deepEqual(
    settings(await first("f0v2-summary")).uninterpretedOffsets,
    [0, 10, 12, 13, 14],
  );
});
test("F0V5 short settings leave menu/duration fields absent and retain trailing bytes instead of reading into the next record", async () => {
  const r = await first("peek5"),
    s = settings(r);
  assert.equal(s.raw.length, 15);
  assert.equal(s.menu, null);
  assert.equal(s.autoTrialDurationRaw, null);
  assert.equal(s.autoTrialDurationDays, null);
  assert.deepEqual(s.uninterpretedOffsets, [0, 12, 13, 14]);
  assert.deepEqual([...s.raw.subarray(12, 14)], [0x99, 0x88]);
  assert.equal(r.report.records[1].deltaSeconds, 1);
  assert.equal(s.flex.mode, "flex");
  assert.equal(s.humidifier.layout, "series60");
});
test("all fixed pressure modes retain encoded slots and explicit uncertainty rather than default2cm support or CPAP-Check slot preference", async () => {
  const modes2 = ["cpap", "bilevel", "auto-cpap", "auto-bilevel", null];
  for (const [at, digital] of [0, 1, 2, 3, 255].entries())
    assert.equal(
      settings(await first("mode2-" + digital)).mode.mode,
      modes2[at],
    );
  const auto = settings(await first("mode2-3")).pressure;
  assert.equal(auto.kind, "auto-bilevel");
  assert.equal(auto.supportMinimum, null);
  assert.equal(auto.supportMaximum.value, 7);
  assert.equal(auto.inferredEpapMaximum, null);
  assert.equal(auto.inferredIpapMinimum, null);
  const modes4 = [
    "cpap",
    "bilevel",
    "auto-cpap",
    "auto-bilevel",
    "auto-trial",
    "cpap-check",
    null,
  ];
  for (const [at, digital] of [0, 32, 64, 96, 128, 160, 255].entries())
    assert.equal(
      settings(await first("mode4-" + digital)).mode.mode,
      modes4[at],
    );
  const encoded = settings(await first("mode4-96")).pressure;
  assert.equal(encoded.supportMinimum.digital, 0);
  assert.equal(encoded.supportMinimum.value, 0);
  const check = settings(await first("checkSlots4")).pressure;
  assert.equal(check.kind, "cpap-check");
  assert.equal(check.minimumSlot.value, 9);
  assert.equal(check.maximumSlot.value, 10);
  assert.equal(check.selectedPressure, null);
  assert.equal(settings(await first("mode4-255")).pressure.kind, "unresolved");
});
test("V4 menu and auto-trial duration are bounded by the actual24byte record and preserve tentative older tubing semantics", async () => {
  const s = settings(await first());
  assert.equal(s.raw.length, 24);
  assert.equal(s.autoTrialDurationRaw, 14);
  assert.equal(s.autoTrialDurationDays, 14);
  assert.equal(s.menu.hoseDiameterMillimeters, 15);
  assert.equal(s.menu.tubingLocked, true);
  assert.equal(s.menu.resistanceLevel, 3);
  assert.equal(s.menu.resistanceLocked, true);
  assert.equal(s.menu.unknownControlBits, 1);
  assert.deepEqual(
    s.uninterpretedOffsets,
    [0, 13, 15, 17, 18, 19, 20, 21, 22, 23],
  );
  const old = settings(await first("f0v2-summary"));
  assert.equal(old.menu.hose15Bit, true);
  assert.equal(old.menu.hoseDiameterMillimeters, null);
  assert.equal(old.menu.tubingLocked, null);
  assert.equal(old.menu.resistanceStatusBit, true);
  assert.equal(old.ramp.minutes, 15);
  assert.equal(old.ramp.pressure.value, 5);
});
test("all65536 Series60 byte pairs preserve raw levels,mode conflicts,no-data ambiguity and reserved bits against independent scalar references", async () => {
  const input = fixedHumidity(),
    truth = fixedHumidityTruth(),
    c = connectPhilipsReports(
      "summary",
      "f0v4",
      undefined,
      { source, maxSettings: 32767, open: () => ({ input }) },
      signal(),
    );
  let n = 0,
    chunks = 0;
  try {
    await c.ready;
    for (;;) {
      const r = await c.read();
      chunks++;
      for (const record of r.report.records) {
        const h = record.settings.humidifier,
          e = truth.subarray(n * 14, n * 14 + 14);
        const mode =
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
            +h.classicBit,
            +h.adaptiveBit,
            +h.heatedTubeBit,
            +h.noDataBit,
            +h.unknownBit20,
            ...h.reservedBits,
            mode,
            h.activeHumidityLevel === null ? 255 : h.activeHumidityLevel,
            +h.modeConflict,
            +h.outsideExpectedRange,
          ],
          [...e],
        );
        assert.deepEqual([...h.raw], [Math.floor(n / 256), n % 256]);
        assert.equal(h.present, h.noDataBit ? null : true);
        n++;
      }
      if (r.done) break;
    }
  } finally {
    await c.close();
  }
  assert.equal(n, 65536);
  assert.equal(chunks, 128);
});
test("all256 Series50 bytes retain encoded presence/level/unknown bits without forcing levels when absent", async () => {
  const input = new Uint8Array(
      readFileSync(
        new URL("./fixtures/philips-fixed-series50.bin", import.meta.url),
      ),
    ),
    truth = readFileSync(
      new URL(
        "./fixtures/philips-fixed-series50-reference.bin",
        import.meta.url,
      ),
    );
  const c = connectPhilipsReports(
    "summary",
    "f0v2",
    undefined,
    { source, open: () => ({ input }) },
    signal(),
  );
  try {
    await c.ready;
    const r = await c.read();
    assert.equal(r.report.records.length, 256);
    for (const [i, record] of r.report.records.entries()) {
      const h = record.settings.humidifier;
      assert.equal(h.layout, "series50");
      assert.deepEqual(
        [+h.present, h.humidityLevel, h.unknownBits, +h.outsideExpectedRange],
        [...truth.subarray(i * 4, i * 4 + 4)],
      );
      assert.equal(h.activeHumidityLevel, h.present ? h.humidityLevel : null);
    }
  } finally {
    await c.close();
  }
});
test("Series60 no-data and spurious combined tube/adaptive flags stay visible without source fallbacklevel3 or cleared bits", async () => {
  const r = await first(),
    h = r.report.records.find((x) => x.kind === "humidifier-change").humidifier;
  assert.equal(h.noDataBit, true);
  assert.equal(h.present, null);
  assert.equal(h.activeHumidityLevel, null);
  assert.equal(h.humidityLevel, 4);
  assert.equal(h.mode, null);
  const mask = r.report.records.find((x) => x.kind === "mask-on");
  assert.equal(mask.humidifier.mode, "heated-tube");
  assert.equal(mask.humidifier.tubeTemperatureLevel, 5);
  assert.deepEqual([...mask.extension], [0xa1, 0xb2, 0xc3]);
});
test("fixed Flex flags retain enable/lock/rise/plain/plus bits with family-specific interpretation", async () => {
  const older = settings(await first("f0v2-summary")).flex;
  assert.equal(older.digital, 0x93);
  assert.equal(older.mode, "rise-time");
  assert.equal(older.riseTimeBit, true);
  assert.equal(older.level, 3);
  const newer = settings(await first()).flex;
  assert.equal(newer.mode, "a-flex");
  assert.equal(newer.plusBit, true);
  assert.equal(newer.level, 2);
  assert.equal(newer.locked, false);
  const dorma = settings(await first("f0v5-compliance")).flex;
  assert.equal(dorma.mode, "flex");
  assert.equal(dorma.plainFlexBit, true);
  assert.equal(dorma.locked, true);
});
test("mask/off/elapsed/humidifier deltas keep exact seconds and opaque statistics without minute rounding or inferred usage totals", async () => {
  const older = await first("f0v2-summary");
  assert.equal(older.report.timeline.knownDeltaSumSeconds, 121);
  assert.equal(older.report.records[2].extension.length, 31);
  assert.equal(older.report.records[2].ahi, undefined);
  assert.equal(older.report.records[3].humidifier.layout, "series50");
  assert.equal(older.report.records[3].humidifier.humidityLevel, 3);
  const newer = await first();
  assert.equal(newer.report.timeline.knownDeltaSumSeconds, 65658);
  assert.equal(newer.report.records[2].extension.length, 34);
  assert.equal(newer.report.timeline.verifiedSessionDurationSeconds, null);
  assert.equal(
    (await first("f0v5-compliance")).report.records[2].extension.length,
    13,
  );
});
test("clock/clear candidates preserve unsigned words and fence subsequent times without changing the source clock", async () => {
  for (const fv of [2, 3, 4, 5]) {
    const r = await first("clock" + fv);
    assert.equal(r.report.records[0].timestampWord, 0xffffffff);
    assert.equal(r.report.timeline.relativeOffsetsComplete, false);
    assert.equal(r.report.timeline.knownDeltaSumSeconds, 0);
  }
  for (const name of ["clear2", "clear3", "clear4", "clear4-compliance"]) {
    const r = await first(name);
    assert.equal(r.report.records[0].kind, "clear-candidate");
    assert.equal(r.report.records[0].raw.length, 1);
    assert.equal(r.report.timeline.relativeOffsetsComplete, false);
  }
  const mixed = await first("clockBarrier4");
  assert.equal(mixed.report.records[0].timestampWord, 0x80000000);
  assert.equal(mixed.report.records[1].relativeSeconds, null);
  assert.equal(mixed.report.timeline.knownDeltaSumSeconds, 3);
});
test("unknown/commented-out fixed codes and partial records reject rather than guessing widths or crossing into a following session", async () => {
  for (const name of [
    "unknown2",
    "unknown5clear",
    "inactive4elapsed",
    "truncated2",
    "truncated4",
  ]) {
    const c = connect(name);
    try {
      await c.ready;
      await assert.rejects(c.read(), {
        code: name.startsWith("truncated") ? "truncated" : "unsupported",
      });
      assert.equal(c.closed, true);
    } finally {
      await c.close();
    }
    const raw = connectPhilipsPrs1(
      undefined,
      { source, open: () => ({ input: bytes(name) }) },
      signal(),
    );
    try {
      await raw.ready;
      assert.deepEqual((await raw.read()).chunk.raw, bytes(name));
    } finally {
      await raw.close();
    }
  }
});
test("fixed byte-field budget applies across all equipment-on declarations with no duplicate collapse", async () => {
  const c = connect("repeated4", { maxSettings: 27 });
  try {
    await c.ready;
    await assert.rejects(c.read(), { code: "capacity" });
  } finally {
    await c.close();
  }
  const r = await first("repeated4", { maxSettings: 28 });
  assert.equal(r.report.settingsEntries, 28);
  assert.equal(r.report.records.length, 2);
  assert.deepEqual(
    r.report.records.map((x) => x.settings.mode.mode),
    ["cpap", "auto-cpap"],
  );
  assert.equal((await first("f0v2-summary")).report.settingsEntries, 10);
  assert.equal((await first("f0v5-compliance")).report.settingsEntries, 11);
});
test("header-only setup and finite common profile reuse the same report factory and canonical native owner", async () => {
  const input = bytes("f0v4-summary");
  let reads = 0,
    closes = 0;
  const d = createHealthApi({
    pap: philipsReportsDevice("summary", "f0v4", {
      source,
      open: () => ({
        input: {
          size: input.length,
          read: async (at, n) => {
            reads += n;
            return input.slice(at, at + n);
          },
        },
        close() {
          closes++;
        },
      }),
    }),
  }).device("pap");
  await d.start(undefined);
  assert.equal(reads, 16);
  assert.equal(d.api.connection().metadata().firstHeader.fileVersion, 2);
  const r = await d.getProfile();
  assert.equal(r.status, "ok");
  assert.equal(r.data.profile, r.raw.report);
  assert.deepEqual(r.raw.chunk.raw, input);
  assert.notEqual((await d.getPressure()).status, "ok");
  assert.equal(d.api.stats().pulls, 1);
  await d.disconnect();
  assert.equal(closes, 1);
});
test("usage-only F0V5 refuses summary at registration and all profiles preserve exact header pins", () => {
  let opens = 0;
  const options = {
    source,
    open() {
      opens++;
      return { input: bytes("f0v5-compliance") };
    },
  };
  assert.throws(() => philipsReportsDevice("summary", "f0v5", options), {
    code: "unsupported",
  });
  assert.throws(
    () =>
      connectPhilipsReports("summary", "f0v5", undefined, options, signal()),
    { code: "unsupported" },
  );
  for (const expected of [
    { fileVersion: 3 },
    { familyVersion: 3 },
    { family: 5 },
    { extension: undefined },
  ])
    assert.throws(
      () =>
        philipsReportsDevice("compliance", "f0v5", { ...options, expected }),
      { code: "input" },
    );
  assert.equal(opens, 0);
  assert.deepEqual(
    Object.keys(philipsReportProfiles).filter((p) => p.startsWith("f0")),
    ["f0v2", "f0v3", "f0v4", "f0v5", "f0v6"],
  );
});
test("actual F0V3 headers remain F0V3 with no properties alias and peer chunks remain independent", async () => {
  const input = join(bytes("f0v3-summary"), bytes("f0v3-summary")),
    c = connect("f0v3-summary", { open: () => ({ input }) });
  try {
    await c.ready;
    assert.equal(c.metadata().firstHeader.familyVersion, 3);
    const a = await c.read(),
      b = await c.read();
    assert.equal(a.chunk.header.familyVersion, 3);
    assert.equal(b.chunk.index, 1);
    assert.equal(a.done, false);
    assert.equal(b.done, true);
  } finally {
    await c.close();
  }
});
test("card reports pin exact file/profile/source and share leases with other adapters without opening properties", async () => {
  const input = bytes("f0v5-compliance"),
    path = "P0/00000010.000";
  let opens = 0,
    closes = 0;
  const card = createPhilipsCard(
    [
      {
        path,
        size: input.length,
        open: () => {
          opens++;
          return {
            input,
            close() {
              closes++;
            },
          };
        },
      },
      {
        path: "PROP.TXT",
        size: 7,
        open: () => {
          throw new Error("not selected");
        },
      },
    ],
    { source },
  );
  const d = createHealthApi({
    pap: card.reportsDevice(path, "compliance", "f0v5"),
  }).device("pap");
  await d.start(undefined);
  await assert.rejects(card.inspect(path));
  const r = await d.getProfile();
  assert.equal(r.status, "ok");
  assert.equal(r.raw.source.deviceId, source.deviceId);
  assert.equal(
    r.raw.source.connectionId,
    JSON.stringify([source.connectionId, path]),
  );
  assert.equal(opens, 1);
  await d.disconnect();
  assert.equal(closes, 1);
  await card.inspect(path);
  assert.equal(opens, 2);
});
test("corrupt CRC and forced cleanup never become silent acceptance or a reusable quarantined path", async () => {
  const input = bytes("f0v4-summary");
  input[input.length - 1] ^= 1;
  const d = createHealthApi({
    pap: philipsReportsDevice("summary", "f0v4", {
      source,
      open: () => ({ input }),
    }),
  }).device("pap");
  await d.start(undefined);
  assert.notEqual((await d.getProfile()).status, "ok");
  await d.disconnect();
  const raw = bytes("f0v2-summary"),
    path = "P0/00000010.001",
    card = createPhilipsCard(
      [
        {
          path,
          size: raw.length,
          open: () => ({ input: raw, close: () => ({ forced: true }) }),
        },
      ],
      { source },
    );
  const q = createHealthApi({
    pap: card.reportsDevice(path, "summary", "f0v2"),
  }).device("pap");
  await q.start(undefined);
  await q.getProfile();
  await q.disconnect();
  assert.equal(q.api.lastCloseResult.forced, true);
  await assert.rejects(card.inspect(path));
});
test("deadline/abort keep late open ownership and early stream return advances without prefetch", async () => {
  const ac = new AbortController();
  ac.abort();
  let opens = 0,
    deliver,
    closes = 0;
  assert.throws(
    () =>
      connectPhilipsReports(
        "summary",
        "f0v4",
        undefined,
        {
          source,
          open() {
            opens++;
            return { input: bytes("f0v4-summary") };
          },
        },
        ac.signal,
      ),
    { code: "aborted" },
  );
  assert.equal(opens, 0);
  const c = connect("f0v4-summary", {
    timeoutMs: 10,
    closeTimeoutMs: 30,
    open: () => new Promise((r) => (deliver = r)),
  });
  await assert.rejects(c.ready, { code: "deadline" });
  const closing = c.close();
  deliver({
    input: bytes("f0v4-summary"),
    close() {
      closes++;
    },
  });
  assert.equal((await closing).forced, false);
  assert.equal(closes, 1);
  const raw = bytes("f0v4-summary"),
    input = join(raw, raw),
    d = createHealthApi({
      pap: philipsReportsDevice("summary", "f0v4", {
        source,
        open: () => ({ input }),
      }),
    }).device("pap");
  await d.start(undefined);
  const it = d.stream("profile");
  assert.equal((await it.next()).value.raw.chunk.index, 0);
  await it.return();
  await tick();
  assert.equal(d.api.stats().pulls, 1);
  assert.equal((await d.getProfile()).raw.chunk.index, 1);
  await d.disconnect();
});
test("empty fixed bodies and files end explicitly without synthesizing equipment-on/settings/durations", async () => {
  const r = await first("empty2");
  assert.equal(r.report.records.length, 0);
  assert.equal(r.report.settingsEntries, 0);
  assert.equal(r.report.timeline.verifiedSessionDurationSeconds, null);
  const c = connect("empty2", { open: () => ({ input: new Uint8Array() }) });
  try {
    await c.ready;
    const r = await c.read();
    assert.equal(r.report, null);
    assert.equal(r.done, true);
  } finally {
    await c.close();
  }
});
