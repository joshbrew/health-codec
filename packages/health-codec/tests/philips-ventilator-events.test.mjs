import test from "node:test";
import assert from "node:assert/strict";
import {
  connectPhilipsEvents,
  philipsEventsDevice,
  philipsEvents,
  createPhilipsCard,
  connectPhilipsPrs1,
  philipsEventProfiles,
} from "../dist/files/philips-pap.js";
import { createHealthApi } from "../dist/api/index.js";
import { prs1Source as source, joinPrs1 } from "./fixtures/philips-prs1.mjs";
import {
  ventilatorEventReference as reference,
  ventilatorEventVectors as vectors,
  ventilatorEventBytes as bytes,
  ventilatorIntervalWords,
  ventilatorIntervalScalars,
  ventilatorEventScalars,
} from "./fixtures/philips-ventilator-events.mjs";
const signal = () => new AbortController().signal,
  tick = () => new Promise((r) => setTimeout(r, 0));
const connect = (name = "f3v6", more = {}) =>
  connectPhilipsEvents(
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
const bad = new Set([
  ...[0, 3].flatMap((fv) =>
    [
      "badCount",
      "partial",
      "badSeconds",
      "badWidth",
      "normal",
      "v3Header",
      "zeroCountNonempty",
      "maxCount",
    ].map((n) => n + fv),
  ),
  "shortStats6",
  "shortHypopnea6",
  "shortPb6",
  "shortAlarm6",
  "shortInactive6",
  "missingMap6",
  "duplicateMap6",
]);
test("all40 independently generated F3 interval/timed vectors retain native bytes,checked headers and exact typed record data", async () => {
  for (const [name, v] of Object.entries(vectors)) {
    if (bad.has(name)) continue;
    const r = await first(name);
    assert.equal(r.chunk.header.family, 3);
    assert.equal(r.chunk.header.familyVersion, v.familyVersion);
    assert.equal(r.chunk.integrity.calculated, v.crc);
    assert.deepEqual(r.chunk.raw, bytes(name));
    assert.equal(r.source.targetUserId, source.targetUserId);
    assert.equal(r.source.deviceId, source.deviceId);
    for (const [i, rec] of r.eventBatch.records.entries()) {
      assert.equal(
        Buffer.from(rec.data).toString("hex"),
        v.familyVersion === 6 ? v.expected[i].dataHex : v.recordsHex[i],
      );
      assert.equal(rec.data.buffer, r.chunk.raw.buffer);
      assert.equal(rec.raw.buffer, r.chunk.raw.buffer);
      assert.equal(rec.headerPairIndex === null, v.familyVersion !== 6);
    }
  }
});
test("older header geometry is checked before body reads;bad counts,partial rows,cadence and descriptor widths never resync", async () => {
  for (const fv of [0, 3])
    for (const prefix of [
      "badCount",
      "partial",
      "badSeconds",
      "badWidth",
      "zeroCountNonempty",
      "maxCount",
    ]) {
      const name = prefix + fv,
        input = bytes(name);
      let readBytes = 0;
      const c = connect(name, {
        open: () => ({
          input: {
            size: input.length,
            read: async (at, n) => {
              readBytes += n;
              return input.slice(at, at + n);
            },
          },
        }),
      });
      try {
        await assert.rejects(c.ready, { code: "format" });
        assert.equal(readBytes, vectors[name].headerBytes);
      } finally {
        await c.close();
      }
    }
  for (const fv of [0, 3])
    for (const prefix of ["normal", "v3Header"])
      await assert.rejects(first(prefix + fv), { code: "format" });
});
test("all131072 old native pressure-word rows preserve unsigned LE16values and0.1gain without signed coercion/clamps", async () => {
  for (const fv of [0, 3]) {
    const c = connect("f3v" + fv, {
      open: () => ({ input: ventilatorIntervalWords(fv) }),
    });
    let rows = 0,
      chunks = 0;
    try {
      await c.ready;
      while (true) {
        const r = await c.read();
        chunks++;
        for (const rec of r.eventBatch.records) {
          assert.equal(rec.value.ipapAverage.digital, rows);
          assert.equal(rec.value.epapAverage.digital, 65535 - rows);
          assert.equal(rec.value.ipapAverage.value, rows * 0.1);
          assert.equal(rec.value.epapAverage.value, (65535 - rows) * 0.1);
          assert.equal(rec.code, null);
          assert.equal(rec.length, 16);
          rows++;
        }
        assert.equal(r.eventBatch.events.length, 0);
        if (r.done) break;
      }
    } finally {
      await c.close();
    }
    assert.equal(rows, 65536);
    assert.equal(chunks, 128);
  }
});
test("all1024 scalar records preserve interval flags/counts and V6timed/statistical bytes against independent integer expectations", async () => {
  for (const [j, fv] of [0, 3].entries()) {
    const r = await first("f3v" + fv, {
      open: () => ({ input: ventilatorIntervalScalars(fv) }),
    });
    assert.equal(r.eventBatch.records.length, 256);
    for (const [i, rec] of r.eventBatch.records.entries()) {
      const s = rec.value,
        t = reference.intervalScalarTruth[j][i];
      assert.equal(s.alarms.digital, i);
      assert.equal(s.alarms.apnea, t.alarmApnea);
      assert.equal(s.alarms.disconnect, t.alarmDisconnect);
      assert.equal(s.alarms.lowMinuteVentilation, t.alarmLowMv);
      assert.equal(s.alarms.lowPressure, t.alarmLowPressure);
      assert.equal(s.alarms.unknownBits, t.alarmUnknown);
      assert.equal(s.tidalVolume.value, i * 10);
      assert.equal(s.patientTriggeredBreaths.value, i);
      assert.equal(s.patientTriggeredBreathsOutsideExpectedRange, i > 100);
      assert.equal(s.counts.hypopnea, i);
      assert.equal(s.counts.obstructiveApnea, i);
      assert.equal(s.unintentionalLeak === null, fv === 0);
    }
  }
  const r = await first("f3v6", {
    open: () => ({ input: ventilatorEventScalars() }),
  });
  assert.equal(r.eventBatch.records.length, 512);
  for (let i = 0; i < 256; i++) {
    const tb = r.eventBatch.records[2 * i],
      s = r.eventBatch.records[2 * i + 1].value,
      t = reference.timedScalarTruth[i];
    assert.equal(tb.value.durationMilliseconds, t.milliseconds);
    assert.equal(tb.timing.durationSeconds, t.seconds);
    assert.equal(tb.timing.onsetSeconds, t.onset);
    assert.equal(s.ipapAverage.value, i / 8);
    assert.equal(s.epapAverage.value, i / 8);
    assert.equal(s.tidalVolume.value, i * 10);
    assert.equal(s.flowCandidateDigital, i);
    assert.equal(s.tmvCandidateDigital, i);
    assert.equal(s.unintentionalLeak.value, i);
  }
});
test("version-specific count positions,reserved bytes and absent leakage are retained without expanding count totals into flags", async () => {
  const a = (await first("f3v0")).eventBatch.records[0].value,
    b = (await first("f3v3")).eventBatch.records[0].value;
  assert.deepEqual(a.counts, {
    hypopnea: 3,
    clearAirwayApnea: 4,
    obstructiveApnea: 5,
    interpretation: "partly-tentative-reference",
  });
  assert.equal(a.reservedByte12, 0xa7);
  assert.equal(a.unintentionalLeak, null);
  assert.deepEqual(b.counts, {
    hypopnea: 0xa7,
    clearAirwayApnea: 3,
    obstructiveApnea: 4,
    interpretation: "reference-reported",
  });
  assert.equal(b.reservedByte12, null);
  assert.equal(b.unintentionalLeak.value, 5);
  assert.equal(a.peakFlowCandidate.digital, 27);
  assert.equal(a.peakFlowCandidate.unit, null);
  assert.equal(a.unknownByte9, 71);
  assert.equal(a.derivedPressureSupport, null);
});
test("older alarm masks use confirmed V0bits and only confirmed V3low-pressure interpretation", async () => {
  const a = (await first("f3v0")).eventBatch.records[0].value.alarms,
    b = (await first("f3v3")).eventBatch.records[0].value.alarms;
  assert.deepEqual(a, {
    digital: 15,
    apnea: true,
    disconnect: true,
    lowMinuteVentilation: true,
    lowPressure: true,
    unknownBits: 0,
  });
  assert.deepEqual(b, {
    digital: 15,
    apnea: null,
    disconnect: null,
    lowMinuteVentilation: null,
    lowPressure: true,
    unknownBits: 7,
  });
});
test("nominal120s boundaries never become verified record times,synthetic codes or canonical point events", async () => {
  for (const fv of [0, 3]) {
    const r = await first("f3v" + fv),
      b = r.eventBatch;
    assert.equal(b.timeline.clock, "native-chunk-nominal-intervals");
    assert.equal(b.timeline.knownDeltaSumSeconds, null);
    assert.equal(b.timeline.nominalDurationSeconds, 240);
    assert.equal(b.timeline.verifiedSessionDurationSeconds, null);
    assert.deepEqual(b.events, []);
    assert.deepEqual(b.unprojectedRecordIndices, [0, 1]);
    assert.deepEqual(philipsEvents(r).data.events, []);
    for (const [i, rec] of b.records.entries()) {
      assert.equal(rec.code, null);
      assert.equal(rec.timing.onsetSeconds, null);
      assert.equal(rec.timing.durationSeconds, null);
      assert.equal(rec.interval.nominalStartSeconds, i * 120);
      assert.equal(rec.interval.nominalEndSeconds, (i + 1) * 120);
      assert.equal(rec.interval.verifiedStartSeconds, null);
      assert.equal(rec.interval.verifiedEndSeconds, null);
      assert.equal(rec.interval.verifiedDurationSeconds, null);
      assert.equal(rec.interval.finalInChunk, i === 1);
    }
  }
});
test("F3V6statistics keep shifted pressure slots,unknown candidate bytes and all source units without ASV-only fields", async () => {
  const s = (await first()).eventBatch.records.find(
    (x) => x.value.kind === "ventilator-statistics",
  ).value;
  assert.equal(s.unknownByte0, 0xab);
  assert.equal(s.epapAverage.digital, 49);
  assert.equal(s.ipapAverage.digital, 101);
  assert.equal(s.ipapAverage.gain, 0.125);
  assert.equal(s.derivedPressureSupport, null);
  assert.equal(s.ipapLow, undefined);
  assert.equal(s.totalLeak.value, 33);
  assert.equal(s.respiratoryRate.value, 17);
  assert.equal(s.patientTriggeredBreaths.value, 150);
  assert.equal(s.minuteVentilation.value, 8);
  assert.equal(s.tidalVolume.value, 450);
  assert.equal(s.tidalVolume.unit, "mL");
  assert.equal(s.flowCandidateDigital, 0xc1);
  assert.equal(s.tmvCandidateDigital, 0xd2);
  assert.equal(s.snoreCount, 7);
  assert.equal(s.unintentionalLeak.value, 12);
  assert.equal(s.interval.verifiedDurationSeconds, null);
});
test("V6native timing matches independent integer-ms reference for every known event record", async () => {
  for (const name of ["f3v6", "suffix6", "duration6"]) {
    const b = (await first(name)).eventBatch;
    for (const [i, rec] of b.records.entries()) {
      const e = vectors[name].expected[i];
      assert.equal(rec.timing.deltaSeconds, e.delta);
      assert.equal(rec.timing.knownDeltaSumSeconds, e.sum);
      assert.equal(rec.timing.reportRelativeSeconds, e.relative);
      assert.equal(rec.timing.onsetSeconds, e.onset);
      assert.equal(rec.timing.durationSeconds, e.duration);
    }
  }
  const tb = (await first()).eventBatch.records[0];
  assert.equal(tb.value.durationMilliseconds, 2100);
  assert.equal(tb.timing.onsetSeconds, 7.9);
  assert.equal(tb.timing.onsetBasis, "reference-end-duration");
});
test("supported V6alarm records have no extra data bytes and retain point timing with null duration", async () => {
  const b = (await first()).eventBatch,
    alarms = b.records.filter((x) => x.value.kind === "alarm");
  assert.deepEqual(
    alarms.map((x) => x.value.name),
    ["apnea", "low-minute-ventilation"],
  );
  for (const rec of alarms) {
    assert.equal(rec.length, 2);
    assert.equal(rec.value.durationSeconds, null);
    assert.equal(rec.timing.onsetSeconds, rec.timing.reportRelativeSeconds);
    assert.equal(rec.extension.length, 0);
    assert.ok(b.events.some((e) => e.channel === rec.index));
  }
});
test("V6point lag,unknown hypopnea byte,RERA and negative onset remain distinct from event duration", async () => {
  const b = (await first()).eventBatch,
    oa = b.records.find((x) => x.code === 4),
    hyp = b.records.find((x) => x.code === 6),
    rera = b.records.find((x) => x.code === 8);
  assert.ok(oa.timing.onsetSeconds < 0);
  assert.equal(oa.timing.durationSeconds, null);
  assert.equal(hyp.value.uninterpretedByte, 99);
  assert.equal(hyp.value.lagSeconds, 5);
  assert.equal(rera.value.name, "rera");
  for (const rec of b.records.filter((x) => x.value.kind === "flag"))
    assert.equal(rec.timing.durationSeconds, null);
  assert.equal(b.records.find((x) => x.code === 3).value.durationSeconds, null);
});
test("periodic-breathing/large-leak words preserve full unsigned range and2xseconds", async () => {
  const b = (await first("duration6")).eventBatch;
  assert.deepEqual(
    b.records.filter((x) => x.code === 7).map((x) => x.value.durationSeconds),
    [0, 2, 510, 512, 65534, 65536, 131070],
  );
  assert.equal(b.records.at(-1).value.durationWord, 65535);
  assert.equal(b.records.at(-1).timing.onsetSeconds, 65535 - 255 - 131070);
});
test("unknown/inactive V6mapped bodies fence later onsets and retain raw delta candidates without guessing time", async () => {
  for (const name of [
    "unknown-0",
    "unknown-14",
    "unknown-15",
    "unknown-112",
    "zeroUnknown6",
  ]) {
    const b = (await first(name)).eventBatch;
    assert.equal(b.records[1].value.kind, "opaque");
    assert.equal(b.records[1].timing.deltaSeconds, null);
    assert.equal(b.records[2].timing.onsetSeconds, null);
    assert.equal(b.timeline.knownDeltaSumSeconds, 20);
    assert.deepEqual(b.timeline.timingBarrierIndices, [1]);
    assert.equal(b.events.length, 1);
  }
});
test("V6known minima,partial alarm/inactive records and missing/duplicate map entries reject", async () => {
  for (const name of [
    "shortStats6",
    "shortHypopnea6",
    "shortPb6",
    "shortAlarm6",
    "shortInactive6",
    "missingMap6",
  ])
    await assert.rejects(first(name), { code: "format" });
  await assert.rejects(first("duplicateMap6"), { code: "unsupported" });
});
test("per-chunk geometry/maps,suffix bytes and nominal clocks remain independent without source session joining", async () => {
  for (const fv of [0, 3]) {
    const c = connect("f3v" + fv, {
      open: () => ({
        input: joinPrs1(bytes("noDescriptors" + fv), bytes("f3v" + fv)),
      }),
    });
    try {
      await c.ready;
      const a = await c.read(),
        b = await c.read();
      assert.equal(a.eventBatch.records.length, 1);
      assert.equal(b.eventBatch.records.length, 2);
      assert.equal(b.eventBatch.records[0].interval.nominalStartSeconds, 0);
      assert.notEqual(
        a.eventBatch.timeline.clockId,
        b.eventBatch.timeline.clockId,
      );
      assert.equal(b.chunk.header.interval.trailingByte, 255);
    } finally {
      await c.close();
    }
  }
  const c = connect("f3v6", {
    open: () => ({ input: joinPrs1(bytes("f3v6"), bytes("suffix6")) }),
  });
  try {
    await c.ready;
    await c.read();
    const r = await c.read();
    assert.deepEqual([...r.eventBatch.records[0].extension], [254, 253]);
    assert.deepEqual([...r.eventBatch.records[1].extension], [252, 251]);
    assert.deepEqual([...r.eventBatch.records[2].extension], [250]);
  } finally {
    await c.close();
  }
});
test("registration enforces interval versus normal header pins and rejects malformed options before host I/O", () => {
  let opens = 0;
  const options = {
    source,
    open: () => {
      opens++;
      return { input: bytes("f3v0") };
    },
  };
  for (const [profile, expected] of [
    ["f3v0", { headerType: 0 }],
    ["f3v3", { fileVersion: 3 }],
    ["f3v6", { headerType: 1 }],
    ["f3v6", { family: 5 }],
  ])
    assert.throws(
      () => philipsEventsDevice(profile, { ...options, expected }),
      { code: "input" },
    );
  for (const maxRecords of [0, 65536, NaN])
    assert.throws(
      () => philipsEventsDevice("f3v0", { ...options, maxRecords }),
      { code: "input" },
    );
  assert.equal(opens, 0);
  assert.equal(philipsEventProfiles.f3v0.headerType, 1);
  assert.equal(philipsEventProfiles.f3v6.headerType, 0);
});
test("demand-only readiness,header-known capacity and CRC failures prevent unwanted reads and successful event exposure", async () => {
  for (const name of ["f3v0", "f3v6"]) {
    const one = bytes(name),
      input = joinPrs1(one, one),
      reads = [];
    const c = connect(name, {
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
        vectors[name].headerBytes,
      );
      await c.read();
      const count = reads.length;
      await tick();
      assert.equal(reads.length, count);
    } finally {
      await c.close();
    }
    const bad = one.slice();
    bad[bad.length - 1] ^= 1;
    await assert.rejects(first(name, { open: () => ({ input: bad }) }), {
      code: "format",
    });
  }
  await assert.rejects(first("f3v0", { maxRecords: 1 }), { code: "capacity" });
  await assert.rejects(first("f3v6", { maxRecords: 1 }), { code: "capacity" });
});
test("common/native/card handles expose typed native interval data,canonical timed events and original ownership with shared leases", async () => {
  const input = bytes("f3v3"),
    path = "P0/00000010.002",
    card = createPhilipsCard(
      [{ path, size: input.length, open: () => ({ input }) }],
      { source },
    ),
    api = createHealthApi({
      old: card.eventsDevice(path, "f3v3"),
      newer: philipsEventsDevice("f3v6", {
        source,
        open: () => ({ input: bytes("f3v6") }),
      }),
    });
  const old = api.device("old");
  await old.start(undefined);
  try {
    await assert.rejects(card.inspect(path));
    assert.equal(old.api.connection().metadata().firstHeader.headerType, 1);
    const r = await old.getEvents();
    assert.equal(r.status, "ok");
    assert.deepEqual(r.data.events.data.events, []);
    assert.equal(r.data.events.raw[0].code, null);
    assert.equal(r.data.events.raw[0].value.counts.hypopnea, 0xa7);
    assert.equal(r.raw.source.targetUserId, source.targetUserId);
  } finally {
    await old.disconnect();
  }
  await card.inspect(path);
  const newer = api.device("newer");
  await newer.start(undefined);
  try {
    const r = await newer.getEvents();
    assert.equal(r.status, "ok");
    assert.equal(
      r.data.events.data.events[0].code.system,
      "Philips-PRS1-f3v6-record",
    );
    assert.equal(r.data.events.data.events[0].clock.value, 7.9);
    assert.equal(r.raw.source.deviceId, source.deviceId);
  } finally {
    await newer.disconnect();
  }
});
test("empty interval/timed bodies and whole files remain finite without invented codes,statistics or boundary events", async () => {
  for (const fv of [0, 3, 6]) {
    const r = await first("empty" + fv);
    assert.deepEqual(r.eventBatch.records, []);
    assert.deepEqual(r.eventBatch.events, []);
    assert.equal(r.done, true);
  }
  const r = await first("f3v0", { open: () => ({ input: new Uint8Array() }) });
  assert.equal(r.eventBatch, null);
  assert.equal(r.done, true);
});
test("abort during late interval/timed body reads cannot publish a decoded result and closes the selected handle exactly once", async () => {
  for (const name of ["f3v0", "f3v6"]) {
    const input = bytes(name),
      ac = new AbortController();
    let entered,
      release,
      closes = 0;
    const started = new Promise((r) => {
      entered = r;
    });
    const c = connectPhilipsEvents(
      vectors[name].profile,
      undefined,
      {
        source,
        open: () => ({
          input: {
            size: input.length,
            read: async (at, n) => {
              if (at >= vectors[name].headerBytes) {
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
    const pending = c.read();
    await started;
    ac.abort();
    release();
    await assert.rejects(pending);
    await c.close();
    assert.equal(closes, 1);
  }
});
