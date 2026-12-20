import test from "node:test";
import assert from "node:assert/strict";
import {
  connectPhilipsReports,
  philipsReportsDevice,
  philipsReportProfiles,
  philipsReportSettingCodes,
  connectPhilipsPrs1,
  createPhilipsCard,
} from "../dist/files/philips-pap.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  prs1Source as source,
  joinPrs1 as join,
  prs1HeaderEdit as edit,
  prs1Bytes as envelopeBytes,
} from "./fixtures/philips-prs1.mjs";
import {
  reportVectors as vectors,
  reportBytes as bytes,
  reportHumidity,
  reportHumidityTruth,
} from "./fixtures/philips-reports.mjs";
const signal = () => new AbortController().signal;
const tick = () => new Promise((r) => setTimeout(r, 0));
const connect = (name = "summary", more = {}) =>
  connectPhilipsReports(
    vectors[name].mode,
    "f0v6",
    undefined,
    { source, open: () => ({ input: bytes(name) }), ...more },
    signal(),
  );
async function first(name = "summary", more = {}) {
  const c = connect(name, more);
  try {
    await c.ready;
    return await c.read();
  } finally {
    await c.close();
  }
}
const settings = (r) =>
  r.report.records.find((x) => x.kind === "settings").settings;
const setting = (r, code) =>
  settings(r).entries.find((x) => x.code === code).value;
test("summary/compliance retain original checked chunks,ordered record/header bindings,raw views and source assignments", async () => {
  for (const name of ["summary", "compliance"]) {
    const r = await first(name);
    assert.equal(r.report.kind, "philips-prs1-report");
    assert.equal(r.report.profile, "f0v6");
    assert.equal(r.report.format, vectors[name].mode);
    assert.deepEqual(r.chunk.raw, bytes(name));
    assert.equal(r.chunk.header.extension, name === "summary" ? 1 : 0);
    assert.equal(r.source.deviceId, source.deviceId);
    assert.equal(r.source.targetUserId, source.targetUserId);
    assert.equal(r.done, true);
    assert.deepEqual(
      r.report.records.map((x) => x.code),
      vectors[name].codes,
    );
    for (const record of r.report.records) {
      const pair = r.chunk.header.headerBlock[record.headerPairIndex];
      assert.equal(pair.code, record.code);
      assert.equal(pair.size, record.length);
      assert.deepEqual(
        record.raw,
        r.chunk.payload.subarray(
          record.payloadOffset,
          record.payloadOffset + record.length + 1,
        ),
      );
      assert.equal(record.raw.buffer, r.chunk.raw.buffer);
      assert.equal(record.data.buffer, r.chunk.raw.buffer);
    }
    assert.equal(
      r.report.records[0].kind,
      name === "summary" ? "equipment-on" : "equipment-on-candidate",
    );
  }
});
test("all32 source setting tags and unknown/zero-length tags retain typed data and extensions without a scalar last-wins map", async () => {
  const r = await first(),
    s = settings(r);
  assert.equal(Object.keys(philipsReportSettingCodes).length, 32);
  assert.equal(s.entries.length, 34);
  assert.equal(r.report.settingsEntries, 34);
  for (const code of Object.values(philipsReportSettingCodes))
    assert.ok(s.byCode[code]);
  assert.equal(Object.getPrototypeOf(s.byCode), null);
  assert.equal(setting(r, 0).mode, "cpap");
  assert.equal(setting(r, 0x0a).kind, "cpap-pressure");
  assert.equal(setting(r, 0x0c).initial.value, 9);
  assert.equal(setting(r, 0x0d).maximum.value, 18);
  assert.equal(setting(r, 0x0f).supportMaximum.value, 8);
  assert.equal(setting(r, 0x10).durationDays, 14);
  assert.equal(setting(r, 0x2b).mode, "smart-ramp");
  assert.equal(setting(r, 0x2c).minutes, 30);
  assert.equal(setting(r, 0x2d).pressure.value, 5);
  assert.equal(setting(r, 0x30).level, 3);
  assert.equal(setting(r, 0x38).level, 5);
  assert.equal(setting(r, 0x3b).heated, true);
  assert.equal(setting(r, 0x40).diameterMillimeters, 12);
  assert.equal(setting(r, 0x46).heated, null);
  for (const code of [1, 0x43, 0x44, 0x48])
    assert.deepEqual(setting(r, code), { kind: "opaque", knownCode: true });
  assert.deepEqual(setting(r, 0xfe), { kind: "opaque", knownCode: false });
  assert.equal(s.entries.find((x) => x.code === 0xfd).data.length, 0);
  const extended = settings(await first("extensions"));
  assert.deepEqual([...extended.entries[0].extension], [201]);
  assert.deepEqual([...extended.entries[1].extension], [202, 203]);
  assert.deepEqual([...extended.entries[2].extension], [204]);
  assert.deepEqual([...extended.entries[3].extension], [1, 2]);
});
test("reported pressure settings use0.1cmH2O including negative derived pressure support,without becoming measured waveform values", async () => {
  const r = await first(),
    p = setting(r, 0x0e);
  assert.equal(p.epap.digital, 160);
  assert.equal(p.ipap.value, 10);
  assert.equal(p.pressureSupport.digital, -60);
  assert.equal(p.pressureSupport.value, -6);
  assert.equal(p.pressureSupport.gain, 0.1);
  assert.equal(p.pressureSupport.unit, "cmH2O");
  assert.equal(setting(r, 0x0a).pressure.value, 10);
});
test("duplicate and conflicting modes/settings remain ordered and inhibit context-dependent Flex interpretation", async () => {
  const r = await first("duplicateModes"),
    s = settings(r);
  assert.equal(s.mode.state, "conflicting");
  assert.equal(s.mode.mode, null);
  assert.equal(s.mode.digital, null);
  assert.deepEqual(s.byCode[0], [0, 1]);
  assert.deepEqual(s.duplicateCodes, [0, 0x2f]);
  assert.equal(s.entries[2].value.mode, null);
  assert.equal(s.entries[2].value.contextMode, null);
  assert.deepEqual(
    s.entries.filter((x) => x.code === 0x2f).map((x) => x.value.enabled),
    [false, true],
  );
  const same = settings(await first("identicalModes"));
  assert.equal(same.mode.state, "repeated-identical");
  assert.equal(same.mode.mode, "auto-cpap");
  assert.equal(same.entries[2].value.mode, "a-flex");
});
test("missing/late/unknown mode and absent ramp-type fields never receive guessed defaults or retroactive context", async () => {
  for (const name of ["missingMode", "lateMode"])
    assert.equal(setting(await first(name), 0x2e).mode, null);
  const missing = settings(await first("missingMode"));
  assert.equal(missing.mode.state, "absent");
  assert.equal(missing.byCode[0x2b], undefined);
  assert.equal(missing.entries.find((x) => x.code === 0x2c).value.minutes, 30);
  const unknown = await first("unknownValues");
  assert.equal(setting(unknown, 0).mode, null);
  assert.equal(setting(unknown, 0x2f).enabled, null);
  assert.equal(setting(unknown, 0x2b).mode, null);
  assert.equal(setting(unknown, 0x46).diameterMillimeters, null);
});
test("ambiguous EZ-Start,patient access flags and target-time sentinels retain native intent without heuristic aliases", async () => {
  const r = await first();
  for (const code of [0x2a, 0x42]) {
    assert.equal(setting(r, code).enabled, null);
    assert.equal(setting(r, code).interpretation, "ambiguous-in-reference");
  }
  assert.equal(setting(r, 0x4a).name, "patientControlsAccess");
  assert.equal(setting(r, 0x4a).enabled, false);
  assert.equal(setting(r, 0x4b).name, "patientDataAccess");
  assert.equal(setting(r, 0x4b).enabled, true);
  const t = settings(await first("targetTime")).entries.map((x) => x.value);
  assert.deepEqual(
    t.map((x) => x.mode),
    ["off", "auto", "duration", "duration", "duration", "unknown", "unknown"],
  );
  assert.deepEqual(
    t.map((x) => x.hours),
    [null, null, 4, 4.5, 10, null, null],
  );
});
test("all65536 humidifier byte pairs agree with independent integer scalar expectations without copying conflicting levels", async () => {
  const input = reportHumidity(),
    truth = reportHumidityTruth(),
    c = connectPhilipsReports(
      "summary",
      "f0v6",
      undefined,
      { source, open: () => ({ input }) },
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
        const h = record.settings.entries[0].value.humidifier,
          e = truth.subarray(n * 11, n * 11 + 11);
        assert.deepEqual(
          [
            h.modeCode,
            h.humidityLevel,
            h.tubeHumidityLevel,
            h.tubeTemperatureLevel,
            ...h.reservedLowBits,
            h.present === null ? 2 : h.present ? 1 : 0,
            h.activeHumidityLevel === null ? 255 : h.activeHumidityLevel,
            h.levelsAgree ? 1 : 0,
            h.humidityOutsideExpectedRange ? 1 : 0,
            h.heatedTubeTemperatureOutsideExpectedRange ? 1 : 0,
          ],
          [...e],
        );
        assert.deepEqual([...h.raw], [Math.floor(n / 256), n % 256]);
        n++;
      }
      if (r.done) break;
    }
  } finally {
    await c.close();
  }
  assert.equal(n, 65536);
  assert.equal(chunks, 32);
});
test("documented deltas accumulate in native chunk-relative seconds,not verified session/sleep duration", async () => {
  const s = await first(),
    c = await first("compliance");
  assert.equal(s.report.timeline.knownDeltaSumSeconds, 78);
  assert.equal(c.report.timeline.knownDeltaSumSeconds, 69);
  assert.equal(s.report.timeline.originRawSeconds, 0x80000000);
  assert.equal(s.report.timeline.verifiedSessionDurationSeconds, null);
  assert.equal(s.report.timeline.relativeOffsetsComplete, true);
  const timed = s.report.records.filter((x) => "deltaSeconds" in x);
  assert.deepEqual(
    timed.map((x) => x.deltaSeconds),
    [5, 60, 7, 3, 2, 1],
  );
  assert.deepEqual(
    timed.map((x) => x.relativeSeconds),
    [5, 65, 72, 75, 77, 78],
  );
  assert.equal(timed[0].humidifier.mode, "heated-tube");
  assert.equal(timed[3].humidifier.present, false);
  assert.equal(timed.at(-1).extension.length, 10);
});
test("unknown outer records and unclassified compliance slice5 fence later relative offsets while preserving known delta evidence", async () => {
  for (const name of ["unknownGap", "complianceGap"]) {
    const r = await first(name),
      t = r.report.timeline;
    assert.equal(t.relativeOffsetsComplete, false);
    assert.deepEqual(t.unknownRecordIndices, [3]);
    assert.equal(r.report.records[2].relativeSeconds, 5);
    assert.equal(r.report.records[4].relativeSeconds, null);
    assert.equal(r.report.records[3].timeEffect, "unknown");
    assert.ok(t.knownDeltaSumSeconds > 5);
  }
  const z = await first("zeroUnknown");
  assert.equal(z.report.records[1].raw.length, 1);
  assert.equal(z.report.records.at(-1).knownDeltaSumSeconds, 65535);
  assert.equal(z.report.records.at(-1).relativeSeconds, null);
});
test("tentative statistics remain complete opaque data rather than invented OA/AHI/pressure/usage counters", async () => {
  const r = await first(),
    s = r.report.records.find((x) => x.code === 8);
  assert.equal(s.kind, "opaque");
  assert.equal(s.knownCode, true);
  assert.equal(s.timeEffect, "none-in-reference");
  assert.deepEqual(
    [...s.data],
    Array.from({ length: 31 }, (_, i) => i),
  );
  assert.equal(s.ahi, undefined);
  assert.equal(s.oaCount, undefined);
  assert.equal(s.pressure, undefined);
});
test("setup reads first header only;each demand decodes one CRC-checked body and does not prefetch while held", async () => {
  const a = bytes("summary"),
    input = join(a, a);
  let reads = [];
  const c = connect("summary", {
    open: () => ({
      input: {
        size: input.length,
        read: async (at, n) => {
          reads.push([at, n]);
          return input.slice(at, at + n);
        },
      },
    }),
  });
  try {
    await c.ready;
    assert.equal(
      reads.reduce((a, [, n]) => a + n, 0),
      vectors.summary.headerBytes,
    );
    assert.equal(c.metadata().verifiedChunks, 0);
    assert.equal((await c.read()).done, false);
    const count = reads.length;
    await tick();
    assert.equal(reads.length, count);
    assert.equal((await c.read()).done, true);
  } finally {
    await c.close();
  }
});
test("finite common profile returns complete native report/chunk with one canonical .api and no settings-as-measurements getters", async () => {
  let closes = 0;
  const d = createHealthApi({
    pap: philipsReportsDevice("summary", "f0v6", {
      source,
      open: () => ({
        input: bytes("summary"),
        close() {
          closes++;
        },
      }),
    }),
  }).device("pap");
  await d.start(undefined);
  const r = await d.getProfile();
  assert.equal(r.status, "ok");
  assert.equal(r.data.profile, r.raw.report);
  assert.deepEqual(r.raw.chunk.raw, bytes("summary"));
  assert.notEqual((await d.getPressure()).status, "ok");
  assert.notEqual((await d.getSleep()).status, "ok");
  assert.notEqual((await d.getEvents()).status, "ok");
  assert.equal(d.specific, undefined);
  assert.equal(d.api.stats().pulls, 1);
  await d.disconnect();
  assert.equal(closes, 1);
});
test("short known TLVs,overrunning lengths and one-byte tails reject whole decoded chunks without silent suffix repair", async () => {
  for (const name of ["shortKnown", "overrun", "oddTail"]) {
    const c = connect(name);
    try {
      await c.ready;
      await assert.rejects(c.read(), (e) =>
        ["format", "truncated"].includes(e.code),
      );
      assert.equal(c.closed, true);
    } finally {
      await c.close();
    }
  }
});
test("ambiguous duplicate header length declarations reject at setup but remain accessible in the raw envelope reader", async () => {
  const c = connect("duplicateHeader");
  await assert.rejects(c.ready, { code: "unsupported" });
  await c.close();
  const raw = connectPhilipsPrs1(
    undefined,
    { source, open: () => ({ input: bytes("duplicateHeader") }) },
    signal(),
  );
  try {
    await raw.ready;
    assert.ok((await raw.read()).chunk.header.duplicateHeaderCodes.includes(1));
  } finally {
    await raw.close();
  }
});
test("missing header size mappings and too-short known record bodies reject with original bytes still available natively", async () => {
  // Change an unused map key to remove the binding for a used body code;header remains checksum-valid.
  const raw = edit(bytes("summary"), 16, 0xfc);
  const c = connect("summary", { open: () => ({ input: raw }) });
  try {
    await c.ready;
    await assert.rejects(c.read(), { code: "format" });
  } finally {
    await c.close();
  }
  const short = edit(bytes("summary"), 17, 0);
  const d = connect("summary", { open: () => ({ input: short }) });
  try {
    await d.ready;
    await assert.rejects(d.read(), { code: "format" });
  } finally {
    await d.close();
  }
});
test("record and nested-setting budgets apply per chunk across repeated settings slices,not independently per slice", async () => {
  for (const [name, options] of [
    ["summary", { maxRecords: 2 }],
    ["summary", { maxSettings: 33 }],
    ["repeatedSettings", { maxSettings: 39 }],
  ]) {
    const c = connect(name, options);
    try {
      await c.ready;
      await assert.rejects(c.read(), { code: "capacity" });
    } finally {
      await c.close();
    }
  }
  const r = await first("repeatedSettings", { maxSettings: 40 });
  assert.equal(r.report.settingsEntries, 40);
  assert.equal(r.report.records.filter((x) => x.kind === "settings").length, 2);
});
test("header tables vary per chunk and native session/timestamp changes remain separate instead of merging reports", async () => {
  const later = edit(edit(bytes("extensions"), 7, 17), 11, 18),
    input = join(bytes("summary"), later),
    d = createHealthApi({
      pap: philipsReportsDevice("summary", "f0v6", {
        source,
        open: () => ({ input }),
      }),
    }).device("pap");
  await d.start(undefined);
  const seen = [];
  for await (const r of d.stream("profile")) seen.push(r);
  assert.equal(seen.length, 2);
  assert.notEqual(
    seen[0].raw.chunk.header.sessionId,
    seen[1].raw.chunk.header.sessionId,
  );
  assert.notEqual(
    seen[0].data.profile.timeline.originRawSeconds,
    seen[1].data.profile.timeline.originRawSeconds,
  );
  assert.notEqual(
    seen[0].raw.chunk.header.headerBlock.length,
    seen[1].raw.chunk.header.headerBlock.length,
  );
  assert.equal(d.api.stats().pulls, 2);
  await d.disconnect();
});
test("card reports select exact .000/.001 handles and share per-file lease/cleanup without reading properties or siblings", async () => {
  const path = "P-SERIES/A/P0/00000010.001",
    input = bytes("summary");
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
        path: "P-SERIES/A/PROP.TXT",
        size: 7,
        open: () => {
          throw new Error("not selected");
        },
      },
    ],
    { source },
  );
  const d = createHealthApi({
    pap: card.reportsDevice(path, "summary", "f0v6"),
  }).device("pap");
  await d.start(undefined);
  await assert.rejects(card.inspect(path));
  assert.equal(opens, 1);
  const r = await d.getProfile();
  assert.equal(r.status, "ok");
  assert.equal(r.raw.source.deviceId, source.deviceId);
  assert.equal(r.raw.source.targetUserId, source.targetUserId);
  assert.equal(
    r.raw.source.connectionId,
    JSON.stringify([source.connectionId, path]),
  );
  await d.disconnect();
  assert.equal(closes, 1);
  await card.inspect(path);
  assert.equal(opens, 2);
  assert.throws(() => card.reportsDevice(path, "compliance", "f0v6"), {
    code: "input",
  });
});
test("unsupported profiles/kinds/contradictory pins and invalid budgets reject before any opener", () => {
  let opens = 0;
  const options = {
    source,
    open() {
      opens++;
      return { input: bytes("summary") };
    },
  };
  for (const [k, p, o] of [
    ["other", "f0v6", {}],
    ["summary", "f9v9", {}],
    ["summary", "toString", {}],
    ["summary", "f0v6", { expected: { fileVersion: 2 } }],
    ["summary", "f0v6", { expected: { familyVersion: 4 } }],
    ["compliance", "f0v6", { expected: { extension: 1 } }],
    ["summary", "f0v6", { expected: { family: undefined } }],
    ["summary", "f0v6", { expected: null }],
    ["summary", "f0v6", { maxRecords: 0 }],
    ["summary", "f0v6", { maxSettings: 32768 }],
  ]) {
    assert.throws(() => philipsReportsDevice(k, p, { ...options, ...o }), {
      code: "input",
    });
    assert.throws(
      () =>
        connectPhilipsReports(k, p, undefined, { ...options, ...o }, signal()),
      { code: "input" },
    );
  }
  assert.equal(opens, 0);
  assert.equal(philipsReportProfiles.f0v6.minimumSummaryBytes, 51);
});
test("CRC corruption prevents any report result;forced native cleanup remains visible and quarantines the card path", async () => {
  const input = bytes("summary");
  input[input.length - 1] ^= 1;
  const d = createHealthApi({
    pap: philipsReportsDevice("summary", "f0v6", {
      source,
      open: () => ({ input }),
    }),
  }).device("pap");
  await d.start(undefined);
  assert.notEqual((await d.getProfile()).status, "ok");
  await d.disconnect();
  const raw = bytes("summary"),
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
    pap: card.reportsDevice(path, "summary", "f0v6"),
  }).device("pap");
  await q.start(undefined);
  assert.equal((await q.getProfile()).status, "ok");
  await q.disconnect();
  assert.equal(q.api.lastCloseResult.forced, true);
  await assert.rejects(card.inspect(path));
});
test("pre-abort and late opener deadline do not publish a report and acknowledge eventual close exactly once", async () => {
  const ac = new AbortController();
  ac.abort();
  let opens = 0,
    deliver,
    closes = 0;
  assert.throws(
    () =>
      connectPhilipsReports(
        "summary",
        "f0v6",
        undefined,
        {
          source,
          open() {
            opens++;
            return { input: bytes("summary") };
          },
        },
        ac.signal,
      ),
    { code: "aborted" },
  );
  assert.equal(opens, 0);
  const c = connect("summary", {
    timeoutMs: 10,
    closeTimeoutMs: 30,
    open: () => new Promise((r) => (deliver = r)),
  });
  await assert.rejects(c.ready, { code: "deadline" });
  const closing = c.close();
  deliver({
    input: bytes("summary"),
    close() {
      closes++;
    },
  });
  assert.equal((await closing).forced, false);
  assert.equal(closes, 1);
  assert.throws(() => c.metadata(), { code: "closed" });
});
test("an empty file yields explicit finite null report without fabricated settings,records or timing", async () => {
  const c = connect("summary", { open: () => ({ input: new Uint8Array() }) });
  try {
    await c.ready;
    const r = await c.read();
    assert.equal(r.chunk, null);
    assert.equal(r.report, null);
    assert.equal(r.done, true);
  } finally {
    await c.close();
  }
});
test("all30 known mode/Flex combinations use only the documented compatible interpretation", async () => {
  const expected = [
    ["none", "c-flex", "c-flex-plus", null, null, null],
    ["none", "bi-flex", null, "rise-time", null, null],
    ["none", "c-flex", "a-flex", null, "p-flex", null],
    ["none", "bi-flex", null, "rise-time", null, null],
    ["none", "c-flex", "c-flex-plus", null, null, null],
  ].flat();
  const r = await first("flexMatrix");
  assert.deepEqual(
    r.report.records.map((record) => record.settings.entries[1].value.mode),
    expected,
  );
  assert.equal(r.report.settingsEntries, 60);
});
test("selected source byte floors reject short report bodies while the raw checked envelope remains readable", async () => {
  for (const kind of ["summary", "compliance"]) {
    const raw =
      kind === "summary"
        ? envelopeBytes("empty3")
        : edit(envelopeBytes("empty3"), 6, 0);
    const c = connectPhilipsReports(
      kind,
      "f0v6",
      undefined,
      { source, open: () => ({ input: raw }) },
      signal(),
    );
    await assert.rejects(c.ready, { code: "format" });
    await c.close();
    const original = connectPhilipsPrs1(
      undefined,
      { source, open: () => ({ input: raw }) },
      signal(),
    );
    try {
      await original.ready;
      assert.equal((await original.read()).chunk.payload.length, 0);
    } finally {
      await original.close();
    }
  }
});
