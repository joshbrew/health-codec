import test from "node:test";
import assert from "node:assert/strict";
import {
  connectPhilipsEvents,
  philipsEventsDevice,
  philipsEvents,
  philipsEventProfiles,
  connectPhilipsPrs1,
  createPhilipsCard,
} from "../dist/files/philips-pap.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  prs1Source as source,
  joinPrs1 as join,
  prs1HeaderEdit as edit,
} from "./fixtures/philips-prs1.mjs";
import {
  eventVectors as vectors,
  eventBytes as bytes,
} from "./fixtures/philips-events.mjs";
const signal = () => new AbortController().signal;
const tick = () => new Promise((r) => setTimeout(r, 0));
const connect = (name = "f0v6", more = {}) =>
  connectPhilipsEvents(
    vectors[name].profile,
    undefined,
    { source, open: () => ({ input: bytes(name) }), ...more },
    signal(),
  );
async function first(name = "f0v6", more = {}) {
  const c = connect(name, more);
  try {
    await c.ready;
    return await c.read();
  } finally {
    await c.close();
  }
}
test("all selected profile vectors retain exact native event framing,onsets,deltas,durations,raw fields and source", async () => {
  for (const [name, v] of Object.entries(vectors)) {
    if (
      [
        "unknownV2",
        "unknownV4",
        "shortV6",
        "duplicateHeaderV6",
        "truncatedV2",
      ].includes(name)
    )
      continue;
    const r = await first(name),
      b = r.eventBatch;
    assert.equal(b.profile, v.profile);
    assert.deepEqual(r.chunk.raw, bytes(name));
    assert.equal(r.done, true);
    assert.equal(r.source.deviceId, source.deviceId);
    assert.equal(b.records.length, v.expected.length);
    for (let i = 0; i < b.records.length; i++) {
      const a = b.records[i],
        e = v.expected[i];
      assert.equal(a.code, e.code, name);
      assert.equal(a.timing.deltaSeconds, e.delta, name);
      assert.equal(a.timing.knownDeltaSumSeconds, e.sum, name);
      assert.equal(a.timing.reportRelativeSeconds, e.relative, name);
      assert.equal(a.timing.onsetSeconds, e.onset, name);
      assert.equal(a.timing.durationSeconds, e.duration, name);
      assert.equal(Buffer.from(a.data).toString("hex"), e.dataHex);
      assert.equal(a.raw.buffer, r.chunk.raw.buffer);
      assert.equal(a.data.buffer, r.chunk.raw.buffer);
      assert.equal(a.headerPairIndex === null, v.profile !== "f0v6");
    }
  }
});
test("profile-specific code meanings never alias F0V2 signed adjustment with F0V4/6 pressure records or properties family3", async () => {
  assert.deepEqual(Object.keys(philipsEventProfiles).filter(p=>p.startsWith("f0")), ["f0v2", "f0v4", "f0v6"]);
  assert.equal(
    (await first("adjustmentV2")).eventBatch.records[1].value.kind,
    "clock-adjustment-candidate",
  );
  for (const p of ["f0v4", "f0v6"])
    assert.equal(
      (await first(p)).eventBatch.records[0].value.kind,
      "pressure-adjustment",
    );
  assert.throws(
    () =>
      philipsEventsDevice("f0v3", {
        source,
        open: () => ({ input: bytes("f0v2") }),
      }),
    { code: "input" },
  );
});
test("u16 duration edges use1x forF0V2 and2x forF0V4/6 and preserve negative onsets instead of clipping time", async () => {
  for (const p of ["f0v2", "f0v4", "f0v6"]) {
    const r = await first("duration-" + p),
      factor = p === "f0v2" ? 1 : 2;
    const records = r.eventBatch.records;
    assert.equal(records.at(-1).value.durationWord, 65535);
    assert.equal(records.at(-1).timing.durationSeconds, 65535 * factor);
    assert.equal(
      records.at(-1).timing.onsetSeconds,
      65535 - 255 - 65535 * factor,
    );
    assert.ok(records.at(-1).timing.onsetSeconds < 0);
    assert.equal(
      r.eventBatch.events.at(-1).clock.value,
      records.at(-1).timing.onsetSeconds,
    );
  }
});
test("one canonical HealthEvent shape preserves numeric vendor code systems and native relative device clocks", async () => {
  const r = await first(),
    p = philipsEvents(r);
  assert.equal(p.done, true);
  assert.equal(p.raw, r.eventBatch.records);
  assert.equal(p.data.events, r.eventBatch.events);
  for (const e of p.data.events) {
    assert.deepEqual(Object.keys(e).sort(), ["channel", "clock", "code"]);
    assert.equal(e.code.system, "Philips-PRS1-f0v6-record");
    assert.equal(typeof e.code.value, "number");
    assert.equal(e.clock.kind, "device");
    assert.equal(e.clock.unit, "s");
    assert.equal(e.clock.clockId, r.eventBatch.timeline.clockId);
    assert.equal(
      e.clock.value,
      r.eventBatch.records[e.channel].timing.onsetSeconds,
    );
  }
  assert.equal(r.eventBatch.timeline.originRawSeconds, 0x80000000);
  assert.equal(r.eventBatch.timeline.verifiedSessionDurationSeconds, null);
});
test("point flags never invent apnea/hypopnea durations and ambiguous pulse/variable-breathing bytes stay explicit", async () => {
  const b = (await first()).eventBatch;
  const oa = b.records.find((x) => x.code === 6);
  assert.equal(oa.value.name, "obstructive-apnea");
  assert.equal(oa.timing.durationSeconds, null);
  assert.equal(oa.value.lagSeconds, 9);
  const pulse = b.records.find((x) => x.code === 4);
  assert.equal(pulse.value.digital, 7);
  assert.equal(pulse.timing.durationSeconds, null);
  const variable = b.records.find((x) => x.code === 14);
  assert.equal(variable.value.kind, "variable-breathing-candidate");
  assert.equal(variable.value.candidateDurationSeconds, 6);
  assert.equal(variable.timing.onsetSeconds, null);
  assert.ok(b.unprojectedRecordIndices.includes(variable.index));
  assert.ok(!b.events.some((x) => x.channel === variable.index));
  assert.equal(
    b.records.find((x) => x.code === 11).value.uninterpretedByte,
    99,
  );
});
test("snores-at-pressure has no added delta,retains u16 counts and unknown channel codes without a preferred pressure role", async () => {
  const b = (await first()).eventBatch,
    x = b.records.find((x) => x.code === 18);
  assert.equal(x.timing.deltaSeconds, null);
  assert.equal(x.value.snoreCount, 0x1234);
  assert.equal(x.value.pressureChannel, "epap");
  assert.equal(x.value.pressure.value, 8);
  assert.equal(
    x.timing.knownDeltaSumSeconds,
    b.records[x.index - 1].timing.knownDeltaSumSeconds,
  );
  const u = (await first("snoresUnknownV6")).eventBatch.records[0];
  assert.equal(u.value.snoreCount, 65535);
  assert.equal(u.value.pressureChannel, null);
  assert.equal(u.value.pressureChannelCode, 255);
  assert.equal(u.value.pressure.value, 25.5);
});
test("statistics keep native leak/count/pressure bytes without guessing Flex versus average pressure or measured waveform getters", async () => {
  const b = (await first()).eventBatch,
    s = b.records.find((x) => x.code === 17).value;
  assert.equal(s.kind, "statistics");
  assert.equal(s.totalLeakDigital, 33);
  assert.equal(s.totalLeakUnit, "L/min");
  assert.equal(s.snoreCount, 4);
  assert.equal(s.pressure.value, 10.100000000000001);
  assert.equal(s.pressureMeaning, "unresolved");
  assert.equal(s.priorBilevelObserved, true);
  assert.equal(
    (await first("f0v2")).eventBatch.records.find((x) => x.code === 17).value
      .pressure,
    null,
  );
  const extended = (await first("extensionsV6")).eventBatch.records;
  assert.deepEqual([...extended[0].extension], [254, 253]);
  assert.deepEqual([...extended[1].extension], [252]);
});
test("unknown mapped F0V6 records,including zero-body records,fence all subsequent relative onsets and canonical projections", async () => {
  for (const name of ["unknownV6", "zeroUnknownV6"]) {
    const b = (await first(name)).eventBatch;
    assert.equal(b.timeline.relativeOffsetsComplete, false);
    assert.deepEqual(b.timeline.timingBarrierIndices, [1]);
    assert.equal(b.records[2].timing.onsetSeconds, null);
    assert.equal(b.records[2].timing.knownDeltaSumSeconds, 20);
    assert.equal(b.events.length, 1);
    assert.deepEqual(b.unprojectedRecordIndices, [1, 2]);
    assert.equal(b.records[1].value.kind, "opaque");
  }
});
test("F0V2 signed clock-adjustment candidates retain exact negative words but never silently repair subsequent time", async () => {
  const b = (await first("adjustmentV2")).eventBatch;
  const a = b.records[1];
  assert.equal(a.value.word, 0xffcc);
  assert.equal(a.value.candidateSignedSeconds, -52);
  assert.equal(a.timing.deltaSeconds, null);
  assert.equal(a.timing.onsetSeconds, null);
  assert.equal(b.records[2].timing.knownDeltaSumSeconds, 20);
  assert.equal(b.records[2].timing.reportRelativeSeconds, null);
  assert.equal(b.events.length, 1);
});
test("unknown fixed-layout codes stop instead of guessing3bytes and truncated fixed records stop without resync", async () => {
  for (const name of ["unknownV2", "unknownV4", "truncatedV2"]) {
    const c = connect(name);
    try {
      await c.ready;
      await assert.rejects(c.read(), {
        code: name === "truncatedV2" ? "truncated" : "unsupported",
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
test("setup reads first header only and each demand verifies/decodes exactly one body with no prefetch", async () => {
  const a = bytes("f0v6"),
    input = join(a, a);
  let calls = [];
  const c = connect("f0v6", {
    open: () => ({
      input: {
        size: input.length,
        read: async (at, n) => {
          calls.push([at, n]);
          return input.slice(at, at + n);
        },
      },
    }),
  });
  try {
    await c.ready;
    assert.equal(
      calls.reduce((a, [, n]) => a + n, 0),
      vectors.f0v6.headerBytes,
    );
    assert.equal(c.metadata().verifiedChunks, 0);
    assert.equal((await c.read()).done, false);
    const count = calls.length;
    await tick();
    assert.equal(calls.length, count);
    assert.equal((await c.read()).done, true);
  } finally {
    await c.close();
  }
});
test("duplicate header keys,too-short mapped bodies and missing maps reject;unsupported headers never reach an event result", async () => {
  const duplicate = connect("duplicateHeaderV6");
  await assert.rejects(duplicate.ready, { code: "unsupported" });
  await duplicate.close();
  const short = connect("shortV6");
  try {
    await short.ready;
    await assert.rejects(short.read(), { code: "format" });
  } finally {
    await short.close();
  }
  const raw = edit(bytes("f0v6"), 16, 0xfc),
    missing = connect("f0v6", { open: () => ({ input: raw }) });
  try {
    await missing.ready;
    await assert.rejects(missing.read(), { code: "format" });
  } finally {
    await missing.close();
  }
});
test("record budgets apply before another record/HealthEvent allocation and malformed options never open host files", async () => {
  const c = connect("f0v6", { maxRecords: 2 });
  try {
    await c.ready;
    await assert.rejects(c.read(), { code: "capacity" });
  } finally {
    await c.close();
  }
  let opens = 0;
  const options = {
    source,
    open() {
      opens++;
      return { input: bytes("f0v6") };
    },
  };
  for (const [p, more] of [
    ["f0v3", {}],
    ["toString", {}],
    ["f0v6", { expected: { fileVersion: 2 } }],
    ["f0v2", { expected: { familyVersion: 3 } }],
    ["f0v6", { expected: { extension: undefined } }],
    ["f0v6", { expected: { unknown: 1 } }],
    ["f0v6", { maxRecords: 0 }],
    ["f0v6", { maxRecords: 65536 }],
  ]) {
    assert.throws(() => philipsEventsDevice(p, { ...options, ...more }), {
      code: "input",
    });
    assert.throws(
      () =>
        connectPhilipsEvents(p, undefined, { ...options, ...more }, signal()),
      { code: "input" },
    );
  }
  assert.equal(opens, 0);
});
test("common getEvents uses authoritative HealthEventBatch and keeps complete native reading/source in raw", async () => {
  const d = createHealthApi({
    pap: philipsEventsDevice("f0v6", {
      source,
      open: () => ({ input: bytes("f0v6") }),
    }),
  }).device("pap");
  await d.start(undefined);
  const r = await d.getEvents();
  assert.equal(r.status, "ok");
  assert.equal(r.data.events.done, true);
  assert.equal(r.data.events.data.events, r.raw.eventBatch.events);
  assert.equal(r.data.events.raw, r.raw.eventBatch.records);
  assert.deepEqual(r.raw.chunk.raw, bytes("f0v6"));
  assert.equal(r.raw.source.deviceId, source.deviceId);
  assert.equal(r.raw.source.targetUserId, source.targetUserId);
  assert.notEqual((await d.getPressure()).status, "ok");
  assert.equal(d.api.stats().pulls, 1);
  await d.disconnect();
});
test("card event selection shares exact path/source/extension and existing file leases with other native adapters", async () => {
  const path = "P-SERIES/A/P0/00000010.002",
    input = bytes("f0v6");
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
    ],
    { source },
  );
  const d = createHealthApi({ pap: card.eventsDevice(path, "f0v6") }).device(
    "pap",
  );
  await d.start(undefined);
  await assert.rejects(card.inspect(path));
  const r = await d.getProfile();
  assert.equal(r.status, "ok");
  assert.equal(
    r.raw.source.connectionId,
    JSON.stringify([source.connectionId, path]),
  );
  assert.equal(r.raw.source.deviceId, source.deviceId);
  assert.equal(opens, 1);
  await d.disconnect();
  assert.equal(closes, 1);
  await card.inspect(path);
  assert.equal(opens, 2);
  assert.throws(() => card.reportsDevice(path, "summary", "f0v6"), {
    code: "input",
  });
});
test("CRC failure prevents canonical/native data delivery and leaves forced cleanup visible/quarantined", async () => {
  const input = bytes("f0v6");
  input[input.length - 1] ^= 1;
  const d = createHealthApi({
    pap: philipsEventsDevice("f0v6", { source, open: () => ({ input }) }),
  }).device("pap");
  await d.start(undefined);
  assert.notEqual((await d.getEvents()).status, "ok");
  await d.disconnect();
  const raw = bytes("f0v6"),
    path = "P0/00000010.002",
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
  const q = createHealthApi({ pap: card.eventsDevice(path, "f0v6") }).device(
    "pap",
  );
  await q.start(undefined);
  await q.getProfile();
  await q.disconnect();
  assert.equal(q.api.lastCloseResult.forced, true);
  await assert.rejects(card.inspect(path));
});
test("chunk-specific clocks preserve native session/origin changes and variable header maps without joining event timelines", async () => {
  const later = edit(edit(bytes("extensionsV6"), 7, 17), 11, 18),
    input = join(bytes("f0v6"), later),
    c = connect("f0v6", { open: () => ({ input }) });
  try {
    await c.ready;
    const a = await c.read(),
      b = await c.read();
    assert.notEqual(
      a.eventBatch.timeline.clockId,
      b.eventBatch.timeline.clockId,
    );
    assert.notEqual(a.chunk.header.sessionId, b.chunk.header.sessionId);
    assert.notEqual(
      a.eventBatch.timeline.originRawSeconds,
      b.eventBatch.timeline.originRawSeconds,
    );
    assert.equal(b.eventBatch.records[0].extension.length, 2);
    assert.equal(b.done, true);
  } finally {
    await c.close();
  }
});
test("empty checked event bodies and whole files remain explicit finite results without synthetic clinical flags", async () => {
  const body = await first("emptyV6");
  assert.equal(body.eventBatch.records.length, 0);
  assert.equal(body.eventBatch.events.length, 0);
  assert.equal(body.eventBatch.timeline.verifiedSessionDurationSeconds, null);
  assert.equal(body.done, true);
  const c = connect("f0v6", { open: () => ({ input: new Uint8Array() }) });
  try {
    await c.ready;
    const r = await c.read();
    assert.equal(r.eventBatch, null);
    assert.deepEqual(philipsEvents(r), {
      data: { events: [] },
      raw: [],
      done: true,
    });
  } finally {
    await c.close();
  }
});
test("native demand is exclusive and abort during a body range cannot return a late event batch", async () => {
  const input = bytes("f0v6"),
    ac = new AbortController();
  let deliver,
    closes = 0;
  const c = connectPhilipsEvents(
    "f0v6",
    undefined,
    {
      source,
      open: () => ({
        input: {
          size: input.length,
          read: (at, n) =>
            at >= vectors.f0v6.headerBytes
              ? new Promise((r) => (deliver = () => r(input.slice(at, at + n))))
              : Promise.resolve(input.slice(at, at + n)),
        },
        close() {
          closes++;
        },
      }),
    },
    ac.signal,
  );
  await c.ready;
  const pending = c.read();
  await tick();
  await assert.rejects(c.read(), { code: "busy" });
  ac.abort();
  await assert.rejects(pending);
  deliver();
  await tick();
  await c.close();
  assert.equal(closes, 1);
});
test("options are pinned at registration;early stream return releases its consumer lease and the next getter advances", async () => {
  const input = join(bytes("f0v6"), bytes("f0v6")),
    expected = { sessionId: vectors.f0v6.sessionId },
    definition = philipsEventsDevice("f0v6", {
      source,
      expected,
      open: () => ({ input }),
    });
  expected.sessionId = 0;
  const d = createHealthApi({ pap: definition }).device("pap");
  await d.start(undefined);
  const iterator = d.stream("events");
  const a = await iterator.next();
  assert.equal(a.value.raw.chunk.index, 0);
  await iterator.return();
  const next = await d.getProfile();
  assert.equal(next.status, "ok");
  assert.equal(next.raw.chunk.index, 1);
  assert.equal(d.api.stats().pulls, 2);
  await d.disconnect();
});
test("pre-abort opens nothing and a deadline owns late native cleanup without publishing events", async () => {
  const ac = new AbortController();
  ac.abort();
  let opens = 0,
    deliver,
    closes = 0;
  assert.throws(
    () =>
      connectPhilipsEvents(
        "f0v6",
        undefined,
        {
          source,
          open() {
            opens++;
            return { input: bytes("f0v6") };
          },
        },
        ac.signal,
      ),
    { code: "aborted" },
  );
  assert.equal(opens, 0);
  const c = connect("f0v6", {
    timeoutMs: 10,
    closeTimeoutMs: 30,
    open: () => new Promise((r) => (deliver = r)),
  });
  await assert.rejects(c.ready, { code: "deadline" });
  const closing = c.close();
  deliver({
    input: bytes("f0v6"),
    close() {
      closes++;
    },
  });
  assert.equal((await closing).forced, false);
  assert.equal(closes, 1);
});
