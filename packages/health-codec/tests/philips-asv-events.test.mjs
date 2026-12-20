import test from "node:test";
import assert from "node:assert/strict";
import {
  connectPhilipsEvents,
  philipsEventsDevice,
  philipsEvents,
  philipsEventProfiles,
  createPhilipsCard,
  connectPhilipsPrs1,
} from "../dist/files/philips-pap.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  prs1Source as source,
  joinPrs1,
  prs1HeaderEdit as edit,
} from "./fixtures/philips-prs1.mjs";
import {
  asvEventVectors as vectors,
  asvEventBytes as bytes,
  asvEventScalars as scalarBytes,
  asvEventReference,
} from "./fixtures/philips-asv-events.mjs";
const signal = () => new AbortController().signal;
const tick = () => new Promise((r) => setTimeout(r, 0));
const connect = (name = "f5v3", more = {}) =>
  connectPhilipsEvents(
    vectors[name].profile,
    undefined,
    { source, open: () => ({ input: bytes(name) }), ...more },
    signal(),
  );
async function first(name = "f5v3", more = {}) {
  const c = connect(name, more);
  try {
    await c.ready;
    return await c.read();
  } finally {
    await c.close();
  }
}
const record = (r, kind) =>
  r.eventBatch.records.find((x) => x.value.kind === kind);
const bad = new Set([
  "inactive0",
  "inactive1",
  "inactive2",
  "shortStats0",
  "shortStats1",
  "shortStats2",
  "shortStats3",
  "shortHypopnea3",
  "shortPb3",
  "shortInactive0v3",
  "duplicateMap3",
  "missingMap3",
]);

test("all four ASV profiles preserve independent native bytes,CRC,source and exact onset/duration clocks", async () => {
  for (const [name, v] of Object.entries(vectors)) {
    if (bad.has(name)) continue;
    const r = await first(name),
      b = r.eventBatch;
    assert.equal(b.profile, v.profile);
    assert.equal(r.chunk.header.family, 5);
    assert.equal(r.chunk.integrity.calculated, v.crc);
    assert.deepEqual(r.chunk.raw, bytes(name));
    assert.equal(r.source.targetUserId, source.targetUserId);
    assert.equal(r.source.deviceId, source.deviceId);
    assert.equal(b.records.length, v.expected.length);
    for (const [i, a] of b.records.entries()) {
      const e = v.expected[i];
      assert.equal(a.code, e.code, name);
      assert.equal(a.timing.deltaSeconds, e.delta, name);
      assert.equal(a.timing.knownDeltaSumSeconds, e.sum, name);
      assert.equal(a.timing.reportRelativeSeconds, e.relative, name);
      assert.equal(a.timing.onsetSeconds, e.onset, name);
      assert.equal(a.timing.durationSeconds, e.duration, name);
      assert.equal(Buffer.from(a.data).toString("hex"), e.dataHex);
      assert.equal(a.raw.buffer, r.chunk.raw.buffer);
      assert.equal(a.data.buffer, r.chunk.raw.buffer);
      assert.equal(a.headerPairIndex === null, v.profile !== "f5v3");
    }
  }
});
test("version-specific native codes never reuse F0 or neighboring ASV meanings", async () => {
  for (let fv = 0; fv < 4; fv++) {
    const r = await first("f5v" + fv),
      b = r.eventBatch;
    assert.equal(record(r, "epap-adjustment").code, fv === 3 ? 1 : 2);
    assert.equal(record(r, "timed-breath").code, fv === 3 ? 2 : 4);
    assert.equal(
      record(r, "asv-statistics").code,
      fv === 3 ? 3 : fv === 2 ? 14 : 13,
    );
    assert.equal(
      record(r, "periodic-breathing").code,
      fv === 3 ? 10 : fv === 2 ? 12 : 11,
    );
    assert.equal(
      b.records.some((x) => x.value.kind === "large-leak"),
      fv !== 2,
    );
    if (fv === 0) {
      assert.equal(
        record(r, "legacy-humidifier").value.humidifier.raw[0],
        0x85,
      );
      assert.equal(
        b.records.some((x) => x.value.kind === "pressure-pulse"),
        false,
      );
    } else
      assert.equal(record(r, "pressure-pulse").value.durationSeconds, null);
  }
});
test("all2048 scalar records preserve every duration/pressure/statistical byte with exact gain and range evidence", async () => {
  for (let fv = 0; fv < 4; fv++) {
    const c = connectPhilipsEvents(
      "f5v" + fv,
      undefined,
      { source, open: () => ({ input: scalarBytes(fv) }) },
      signal(),
    );
    try {
      await c.ready;
      const r = await c.read();
      assert.equal(r.eventBatch.records.length, 512);
      for (let i = 0; i < 256; i++) {
        const tb = r.eventBatch.records[i * 2],
          st = r.eventBatch.records[i * 2 + 1].value,
          t = asvEventReference.scalars[fv][i];
        assert.equal(tb.value.durationDigital, i);
        assert.equal(tb.value.durationMilliseconds, t.durationMilliseconds);
        assert.equal(tb.value.durationSeconds, t.durationSeconds);
        assert.equal(tb.timing.onsetSeconds, t.onset);
        assert.equal(st.ipapAverage.digital, i);
        assert.ok(Math.abs(st.ipapAverage.value - t.pressure) < 1e-12);
        assert.equal(st.ipapAverage.gain, fv < 2 ? 0.1 : 0.125);
        assert.equal(st.tidalVolume.value, t.tidalVolume);
        assert.equal(st.snoreCount, i);
        assert.equal(st.patientTriggeredBreaths.digital, i);
        assert.equal(st.patientTriggeredBreathsOutsideExpectedRange, i > 100);
        assert.equal(st.unintentionalLeak === null, fv === 0);
        if (fv) assert.equal(st.unintentionalLeak.digital, i);
      }
    } finally {
      await c.close();
    }
  }
});
test("statistics expose every native field with units and leave interval acceptance unresolved", async () => {
  for (let fv = 0; fv < 4; fv++) {
    const r = await first("f5v" + fv),
      s = record(r, "asv-statistics").value;
    assert.deepEqual(
      [
        s.ipapAverage.digital,
        s.ipapLow.digital,
        s.ipapHigh.digital,
        s.epapAverage.digital,
      ],
      [101, 49, 241, 61],
    );
    assert.equal(s.totalLeak.value, 33);
    assert.equal(s.totalLeak.unit, "L/min");
    assert.equal(s.respiratoryRate.value, 17);
    assert.equal(s.respiratoryRate.unit, "breaths/min");
    assert.equal(s.patientTriggeredBreaths.value, 150);
    assert.equal(s.patientTriggeredBreaths.unit, "%");
    assert.equal(s.patientTriggeredBreathsOutsideExpectedRange, true);
    assert.equal(s.minuteVentilation.value, 8);
    assert.equal(s.minuteVentilation.unit, "L/min");
    assert.equal(s.tidalVolume.digital, 45);
    assert.equal(s.tidalVolume.gain, 10);
    assert.equal(s.tidalVolume.value, 450);
    assert.equal(s.tidalVolume.unit, "mL");
    assert.equal(s.snoreCount, 7);
    assert.equal(s.interval.nominalSeconds, 120);
    assert.equal(s.interval.verifiedStartSeconds, null);
    assert.equal(s.interval.verifiedDurationSeconds, null);
    assert.equal(s.unintentionalLeak === null, fv === 0);
    if (fv) assert.equal(s.unintentionalLeak.value, 12);
  }
});
test("timed-breath onsets use integer milliseconds before canonical projection without rounding or doubled gain", async () => {
  for (let fv = 0; fv < 4; fv++) {
    const r = await first("f5v" + fv),
      tb = record(r, "timed-breath"),
      p = philipsEvents(r);
    assert.equal(tb.value.durationDigital, 21);
    assert.equal(tb.value.durationGain, 0.1);
    assert.equal(tb.value.durationMilliseconds, 2100);
    assert.equal(tb.timing.durationSeconds, 2.1);
    assert.equal(tb.timing.onsetBasis, "reference-end-duration");
    assert.equal(
      tb.timing.onsetSeconds,
      (tb.timing.knownDeltaSumSeconds * 1000 - 2100) / 1000,
    );
    assert.equal(
      p.data.events.find((e) => e.channel === tb.index).clock.value,
      tb.timing.onsetSeconds,
    );
    assert.equal(p.raw[tb.index], tb);
  }
});
test("point flags retain report lag and negative onsets without invented apnea durations", async () => {
  for (let fv = 0; fv < 4; fv++) {
    const r = await first("f5v" + fv),
      oa = r.eventBatch.records.find(
        (x) => x.value.kind === "flag" && x.value.name === "obstructive-apnea",
      );
    assert.equal(oa.value.lagSeconds, 200);
    assert.ok(oa.timing.onsetSeconds < 0);
    assert.equal(oa.timing.durationSeconds, null);
    for (const f of r.eventBatch.records.filter((x) => x.value.kind === "flag"))
      assert.equal(f.timing.durationSeconds, null);
  }
});
test("two-byte hypopnea variants retain unknown first byte while V2 code8 remains a one-byte lag", async () => {
  for (let fv = 0; fv < 4; fv++) {
    const b = (await first("f5v" + fv)).eventBatch,
      r = b.records.find((x) => x.code === (fv === 3 ? 7 : 8));
    assert.equal(r.value.kind, "flag");
    assert.equal(r.value.name, "hypopnea");
    assert.equal(r.value.uninterpretedByte, fv === 2 ? null : 99);
    assert.equal(r.value.lagSeconds, fv === 3 ? 5 : 6);
  }
});
test("u16 duration extrema preserve2x seconds and negative interval starts in every ASV profile", async () => {
  for (let fv = 0; fv < 4; fv++) {
    const b = (await first("duration" + fv)).eventBatch;
    assert.deepEqual(
      b.records.map((x) => x.value.durationSeconds),
      [0, 2, 510, 512, 65534, 65536, 131070],
    );
    assert.equal(b.records.at(-1).value.durationWord, 65535);
    assert.equal(b.records.at(-1).timing.onsetSeconds, 65535 - 255 - 131070);
    assert.equal(b.timeline.verifiedSessionDurationSeconds, null);
  }
});
test("unknown mapped V3 bodies,including zero length and inactive codes,fence subsequent timing without guessing deltas", async () => {
  for (const name of [
    "unknown3",
    "zeroUnknown3",
    "inactive0v3",
    "inactive12v3",
  ]) {
    const b = (await first(name)).eventBatch;
    assert.equal(b.records[1].value.kind, "opaque");
    assert.equal(b.records[1].timing.deltaSeconds, null);
    assert.equal(b.records[2].timing.onsetSeconds, null);
    assert.deepEqual(b.timeline.timingBarrierIndices, [1]);
    assert.equal(b.timeline.knownDeltaSumSeconds, 20);
    assert.equal(b.events.length, 1);
  }
});
test("active V3 code15 retains unresolved pressure meaning but its verified delta does not fence the known timeline", async () => {
  const b = (await first("candidate3")).eventBatch,
    r = b.records[1];
  assert.equal(r.value.kind, "pressure-adjustment-candidate");
  assert.equal(r.value.digital, 40);
  assert.equal(r.value.pressure, undefined);
  assert.equal(r.timing.deltaSeconds, 2);
  assert.equal(r.timing.reportRelativeSeconds, 12);
  assert.equal(r.timing.onsetSeconds, null);
  assert.equal(b.records[2].timing.onsetSeconds, 18);
  assert.deepEqual(b.unprojectedRecordIndices, [1]);
  assert.equal(b.timeline.relativeOffsetsComplete, true);
});
test("inactive fixed codes and truncated statistics stop instead of using reference default sizes", async () => {
  for (let fv = 0; fv < 3; fv++) {
    await assert.rejects(first("inactive" + fv), { code: "unsupported" });
    await assert.rejects(first("shortStats" + fv), { code: "truncated" });
  }
});
test("mapped known minima,missing code tables and duplicate keys reject without emitting events", async () => {
  for (const name of [
    "shortStats3",
    "shortHypopnea3",
    "shortPb3",
    "shortInactive0v3",
    "missingMap3",
  ])
    await assert.rejects(first(name), { code: "format" });
  await assert.rejects(first("duplicateMap3"), { code: "unsupported" });
});
test("native extensions and changed maps remain scoped to each checked chunk and source clock", async () => {
  const input = joinPrs1(bytes("f5v3"), bytes("suffix3")),
    c = connect("f5v3", { open: () => ({ input }) });
  try {
    await c.ready;
    const a = await c.read(),
      b = await c.read();
    assert.equal(a.done, false);
    assert.equal(b.done, true);
    assert.deepEqual(
      b.eventBatch.records[0].extension,
      Uint8Array.of(254, 253),
    );
    assert.deepEqual(b.eventBatch.records[1].extension, Uint8Array.of(252));
    assert.notEqual(
      a.eventBatch.timeline.clockId,
      b.eventBatch.timeline.clockId,
    );
  } finally {
    await c.close();
  }
});
test("registration pins each exact family/version and rejects malformed budgets/unknown selectors before I/O", () => {
  let opens = 0;
  const options = {
    source,
    open: () => {
      opens++;
      return { input: bytes("f5v3") };
    },
  };
  for (const expected of [
    { family: 0 },
    { fileVersion: 2 },
    { familyVersion: 2 },
    { extension: 1 },
    { sessionId: undefined },
  ])
    assert.throws(() => philipsEventsDevice("f5v3", { ...options, expected }), {
      code: "input",
    });
  for (const maxRecords of [0, 65536, NaN])
    assert.throws(
      () => philipsEventsDevice("f5v3", { ...options, maxRecords }),
      { code: "input" },
    );
  assert.equal(opens, 0);
  assert.deepEqual(
    Object.keys(philipsEventProfiles).filter((p) => p.startsWith("f5")),
    ["f5v0", "f5v1", "f5v2", "f5v3"],
  );
});
test("header-only readiness and one demanded body preserve bounded no-prefetch acquisition", async () => {
  const one = bytes("f5v3"),
    input = joinPrs1(one, one),
    reads = [];
  const c = connect("f5v3", {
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
      reads.reduce((sum, [, n]) => sum + n, 0),
      vectors.f5v3.headerBytes,
    );
    await c.read();
    const count = reads.length;
    await tick();
    assert.equal(reads.length, count);
    assert.equal(c.metadata().verifiedChunks, 1);
  } finally {
    await c.close();
  }
});
test("CRC failure,wrong actual header and record capacity cannot publish decoded or canonical data", async () => {
  const input = bytes("f5v3");
  input[input.length - 1] ^= 1;
  const c = connect("f5v3", { open: () => ({ input }) });
  try {
    await c.ready;
    await assert.rejects(c.read(), { code: "format" });
  } finally {
    await c.close();
  }
  await assert.rejects(first("f5v3", { maxRecords: 1 }), { code: "capacity" });
  await assert.rejects(
    first("f5v3", { open: () => ({ input: bytes("f5v0") }) }),
    { code: "format" },
  );
});
test("generic getEvents/profile and native api retain typed raw records with one cursor and canonical shape", async () => {
  const d = createHealthApi({
    asv: philipsEventsDevice("f5v2", {
      source,
      open: () => ({ input: bytes("f5v2") }),
    }),
  }).device("asv");
  await d.start(undefined);
  try {
    assert.equal(d.api.connection().metadata().firstHeader.family, 5);
    const r = await d.getEvents();
    assert.equal(r.status, "ok");
    assert.deepEqual(r.raw.chunk.raw, bytes("f5v2"));
    assert.equal(
      r.data.events.raw.find((x) => x.value.kind === "asv-statistics").value
        .ipapAverage.gain,
      0.125,
    );
    assert.equal(r.data.events.done, true);
    assert.equal(
      r.data.events.data.events[0].code.system,
      "Philips-PRS1-f5v2-record",
    );
    assert.equal((await d.getProfile()).status, "source-error");
  } finally {
    await d.disconnect();
  }
});
test("card-selected ASV events share exact path leases with raw readers and retain host identity", async () => {
  const input = bytes("f5v1"),
    path = "P0/00000010.002";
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
            close: () => {
              closes++;
            },
          };
        },
      },
    ],
    { source },
  );
  const d = createHealthApi({ asv: card.eventsDevice(path, "f5v1") }).device(
    "asv",
  );
  await d.start(undefined);
  try {
    await assert.rejects(card.inspect(path));
    const r = await d.getProfile();
    assert.equal(r.status, "ok");
    assert.equal(r.data.profile.profile, "f5v1");
    assert.equal(r.raw.source.deviceId, source.deviceId);
  } finally {
    await d.disconnect();
  }
  await card.inspect(path);
  assert.equal(opens, 2);
  assert.equal(closes, 2);
});
test("empty checked bodies and files have explicit finite results without synthetic statistics or events", async () => {
  for (let fv = 0; fv < 4; fv++) {
    const r = await first("empty" + fv);
    assert.deepEqual(r.eventBatch.records, []);
    assert.deepEqual(philipsEvents(r).data.events, []);
    assert.equal(r.done, true);
  }
  const r = await first("f5v3", { open: () => ({ input: new Uint8Array() }) });
  assert.equal(r.eventBatch, null);
  assert.equal(r.done, true);
});
test("abort during an awaited body read cannot return late native or canonical ASV events", async () => {
  const input = bytes("f5v3"),
    ac = new AbortController();
  let release,
    entered,
    closes = 0;
  const began = new Promise((r) => {
    entered = r;
  });
  const c = connectPhilipsEvents(
    "f5v3",
    undefined,
    {
      source,
      open: () => ({
        input: {
          size: input.length,
          read: async (at, n) => {
            if (at >= vectors.f5v3.headerBytes) {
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
  await began;
  ac.abort();
  release();
  await assert.rejects(pending);
  await c.close();
  assert.equal(closes, 1);
});
