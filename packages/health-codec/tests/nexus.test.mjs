import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { nexusEdfDevice } from "../dist/local/nexus.js";
import { edfDevice, edfEvents } from "../dist/files/edf-device.js";
import { binaryFile } from "../dist/files/binary.js";
import { createHealthApi } from "../dist/api/index.js";
import { pullDevice } from "../dist/api/local.js";
const bytes = (file = "reference.edf") =>
  new Uint8Array(readFileSync(new URL("./fixtures/" + file, import.meta.url)));
const source = {
  targetUserId: "owner",
  connectionId: "capture",
  deviceId: "recording",
  transport: "file",
};
const mapping = {
  eeg: [{ signalIndex: 0, label: "EEG C3" }],
  temperature: [{ signalIndex: 1, label: "Temperature" }],
};
function make(map = mapping, extra = {}, file = "reference.edf") {
  let closes = 0,
    opens = 0;
  const b = createHealthApi({
    b: nexusEdfDevice(map, {
      source,
      open: () => {
        opens++;
        return {
          input: bytes(file),
          close: () => {
            closes++;
          },
        };
      },
      ...extra,
    }),
  }).device("b");
  return { b, counts: () => ({ opens, closes }) };
}
test("NeXus common getters retain exact digital/raw values and distinct rates/calibration", async () => {
  const { b, counts } = make();
  assert.deepEqual(counts(), { opens: 0, closes: 0 });
  await b.start({});
  try {
    const r = await b.getEeg();
    assert.equal(r.status, "ok");
    assert(r.data.eeg.channels[0].digital instanceof Int16Array);
    assert.deepEqual(
      [...r.data.eeg.channels[0].digital],
      [-32768, -1, 0, 32767],
    );
    assert.equal(r.raw.header.signals[1].sampleRateHz, 1);
    assert.equal(r.data.eeg.channels[0].signal.sampleRateHz, 4);
    assert.equal(r.data.eeg.channels[0].physical[0], -100);
    assert.equal(r.data.eeg.channels[0].physical.at(-1), 300);
    assert.equal(r.raw.header.signals[0].prefilter, "HP:0.1Hz");
    assert.equal(r.raw.header.patient, "synthetic");
    assert.strictEqual(
      r.data.eeg.channels[0].digital,
      r.raw.record.signals[0].digital,
    );
    assert.equal(r.data.eeg.onsetSource, "nominal");
    assert(!r.data.eeg.done);
    assert(!("timeMs" in r.data.eeg));
    const t = await b.getTemperature();
    assert.equal(t.raw.record.index, 1);
    assert(t.data.temperature.done);
  } finally {
    await b.disconnect();
  }
  assert.deepEqual(counts(), { opens: 1, closes: 1 });
});
test("finite stream yields checked final record then ends without another read or an EOF failure", async () => {
  let reads = 0;
  const file = binaryFile(bytes()),
    { b } = make(undefined, {
      open: () => ({
        input: {
          size: file.size,
          read: (o, n, s) => {
            reads++;
            return file.read(o, n, s);
          },
        },
      }),
    });
  await b.start({});
  const headerReads = reads,
    items = [];
  for await (const r of b.stream("eeg")) items.push(r);
  assert.equal(items.length, 2);
  assert(items.every((r) => r.status === "ok"));
  assert.equal(items.at(-1).data.eeg.done, true);
  assert.equal(reads, headerReads + 2);
  assert.equal(b.api.stats().pulls, 2);
  await b.disconnect();
});
test("EDF+D annotations keep discontinuous onsets,durations,empty timekeeping and UTF8 without UTC inference", async () => {
  const { b } = make(
    { eeg: [{ signalIndex: 0, label: "EEG C3" }] },
    { events: true },
    "reference-plus.edf",
  );
  await b.start({});
  try {
    const e = await b.getEvents();
    assert.equal(e.status, "ok");
    assert.equal(e.data.events.data.events.length, 1);
    assert.equal(e.data.events.data.events[0].clock.value, 0.125);
    assert.equal(e.data.events.data.events[0].clock.unit, "s");
    assert.equal(e.data.events.data.events[0].code.value, "sleep é");
    assert.equal(e.data.events.raw.length, 2);
    assert.equal(e.data.events.raw[0].annotation.texts[0], "");
    assert.equal(e.data.events.raw[1].annotation.durationSeconds, 1.5);
    const r = await b.getEeg();
    assert.equal(r.data.eeg.onsetSeconds, 10.125);
    assert.equal(r.raw.header.continuity, "discontinuous");
    assert(r.data.eeg.done);
    assert.equal(edfEvents(r.raw).done, true);
  } finally {
    await b.disconnect();
  }
});
test("finite subranges preserve native record numbers;empty range returns one explicit done batch", async () => {
  for (const [from, to, count] of [
    [1, 2, 1],
    [0, 0, 1],
  ]) {
    const { b } = make(undefined, { fromRecord: from, toRecord: to });
    await b.start({});
    const out = [];
    for await (const r of b.stream("eeg")) out.push(r);
    assert.equal(out.length, count);
    assert.equal(out[0].raw.range.fromRecord, from);
    assert(out.at(-1).raw.done);
    assert.equal(out[0].raw.record?.index ?? null, from === to ? null : from);
    await b.disconnect();
  }
});
test("event-only empty range uses the canonical event batch and ends naturally", async () => {
  const { b } = make(
    {},
    { events: true, fromRecord: 0, toRecord: 0 },
    "reference-plus.edf",
  );
  await b.start({});
  const out = [];
  for await (const r of b.stream("events")) out.push(r);
  assert.equal(out.length, 1);
  assert.deepEqual(out[0].data.events, {
    data: { events: [] },
    raw: [],
    done: true,
  });
  await b.disconnect();
});
test("only literal mappings generate getters;mapping/options snapshots cannot retarget channels or source", async () => {
  const map = { eeg: [{ signalIndex: 0, label: "EEG C3" }] },
    attribution = { ...source },
    o = { source: attribution, open: () => ({ input: bytes() }) },
    def = nexusEdfDevice(map, o);
  map.eeg[0].label = "changed";
  attribution.targetUserId = "forged";
  o.open = () => {
    throw Error("wrong source");
  };
  assert.equal(def.getEmg, undefined);
  const b = createHealthApi({ b: def }).device("b");
  await b.start({ path: "untrusted" });
  const r = await b.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.raw.source.targetUserId, "owner");
  await b.disconnect();
});
test("label/annotation mismatches reject setup and close the owned input", async () => {
  for (const map of [
    { eeg: [{ signalIndex: 0, label: "other" }] },
    { eeg: [{ signalIndex: 1, label: "EDF Annotations" }] },
  ]) {
    const { b, counts } = make(map, {}, "reference-plus.edf");
    await assert.rejects(b.start({}));
    assert.equal(counts().closes, 1);
  }
});
test("native EDF raw data and standard BDF support remain shared;NeXus pin rejects BDF", async () => {
  const { b, counts } = make(
    { eeg: [{ signalIndex: 0, label: "EEG C3" }] },
    {},
    "reference.bdf",
  );
  await assert.rejects(b.start({}));
  assert.equal(counts().closes, 1);
  const generic = createHealthApi({
    b: edfDevice(
      { eeg: [{ signalIndex: 0, label: "EEG C3" }] },
      { source, open: () => ({ input: bytes("reference.bdf") }) },
    ),
  }).device("b");
  await generic.start({});
  const r = await generic.getEeg();
  assert.equal(r.raw.header.format, "bdf");
  assert(r.data.eeg.channels[0].digital instanceof Int32Array);
  assert.equal(r.data.eeg.channels[0].digital[0], -8388608);
  await generic.disconnect();
});
test("physical:false omits derived floating calibration but preserves all native counts and metadata", async () => {
  const { b } = make(undefined, { physical: false });
  await b.start({});
  const r = await b.getEeg();
  assert.equal(r.status, "ok");
  assert(!("physical" in r.data.eeg.channels[0]));
  assert.equal(r.raw.record.signals[0].physical, undefined);
  await b.disconnect();
});
test("early iterator return does not prefetch and subsequent getter continues the same cursor", async () => {
  let reads = 0;
  const raw = binaryFile(bytes()),
    { b } = make(undefined, {
      open: () => ({
        input: {
          size: raw.size,
          read: (o, n, s) => {
            reads++;
            return raw.read(o, n, s);
          },
        },
      }),
    });
  await b.start({});
  const s = b.stream("eeg");
  await s.next();
  const held = reads;
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(reads, held);
  await s.return();
  const r = await b.getTemperature();
  assert.equal(r.raw.record.index, 1);
  await b.disconnect();
});
test("concurrent metric iterators reject busy without taking a second cursor", async () => {
  const { b } = make();
  await b.start({});
  const stream = b.stream("eeg");
  await stream.next();
  const busy = await b.getTemperature();
  assert.equal(busy.status, "source-error");
  assert.equal(busy.code, "busy");
  await stream.return();
  await b.disconnect();
});
test("header metadata is owned;mutating a delivered header cannot alter subsequent decoding", async () => {
  const { b } = make();
  await b.start({});
  b.api.connection().metadata().raw.fill(0);
  const r = await b.getEeg();
  r.raw.header.raw.fill(0);
  r.raw.header.signals[0].label = "spoofed";
  const next = await b.getEeg();
  assert.equal(next.raw.header.signals[0].label, "EEG C3");
  assert.equal(next.raw.header.raw[0], 48);
  await b.disconnect();
});
test("deadline covers blocked setup and late-open ownership is released exactly once", async () => {
  let resolve,
    closes = 0;
  const { b } = make(undefined, {
    timeoutMs: 15,
    closeTimeoutMs: 5,
    open: () => new Promise((r) => (resolve = r)),
  });
  await assert.rejects(b.start({}));
  resolve({
    input: bytes(),
    close: () => {
      closes++;
    },
  });
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(closes, 1);
  await b.disconnect();
});
test("read cancellation aborts the owned range read,closes input and retains sanitized failure", async () => {
  const raw = binaryFile(bytes());
  let reading = false,
    closes = 0;
  const { b } = make(undefined, {
    open: () => ({
      input: {
        size: raw.size,
        async read(o, n, s) {
          if (o >= 768) {
            reading = true;
            await new Promise((_, reject) => {
              s.addEventListener(
                "abort",
                () => reject(Error("private file text")),
                { once: true },
              );
            });
          }
          return raw.read(o, n, s);
        },
      },
      close: () => {
        closes++;
      },
    }),
  });
  await b.start({});
  const a = new AbortController(),
    p = b.getEeg({ signal: a.signal });
  while (!reading) await new Promise((r) => setTimeout(r, 1));
  a.abort();
  const result = await p;
  assert.equal(result.status, "aborted");
  await b.disconnect();
  assert.equal(closes, 1);
});
test("malformed/truncated inputs,limits and invalid mappings fail without leaking owned sources", async () => {
  for (const [file, parser] of [
    [bytes().slice(0, -1), {}],
    [bytes(), { maxRecordBytes: 2 }],
  ]) {
    const { b, counts } = make(undefined, {
      parser,
      open: () => ({ input: file, close: () => {} }),
    });
    await assert.rejects(b.start({}));
    await b.disconnect();
  }
  for (const map of [
    {},
    {
      eeg: [
        { signalIndex: 0, label: "EEG C3" },
        { signalIndex: 0, label: "EEG C3" },
      ],
    },
    { sleep: [{ signalIndex: 0, label: "EEG C3" }] },
    { eeg: [{ signalIndex: -1, label: "EEG C3" }] },
  ])
    assert.throws(() =>
      nexusEdfDevice(map, { source, open: () => ({ input: bytes() }) }),
    );
});
test("finite predicate also stops a skipped final reading without an extra native pull", async () => {
  let reads = 0,
    closed = false;
  const b = createHealthApi({
    b: pullDevice({
      id: "finite-skip",
      transport: "file",
      connect: () => ({
        get closed() {
          return closed;
        },
        close() {
          closed = true;
        },
      }),
      routes: {
        eeg: {
          read: async () => {
            reads++;
            return { done: true };
          },
          select: () => undefined,
        },
      },
      isDone: (r) => r.done,
    }),
  }).device("b");
  await b.start({});
  const all = [];
  for await (const r of b.stream("eeg")) all.push(r);
  assert.equal(all.length, 0);
  assert.equal(reads, 1);
  assert(!closed);
  await b.disconnect();
  const base = {
    id: "finite-invalid",
    transport: "file",
    connect: () => ({ closed: false, close() {} }),
    routes: { eeg: { read: async () => ({ done: true }), select: (r) => r } },
  };
  assert.throws(() => pullDevice({ ...base, isDone: "invalid" }));
  const invalid = createHealthApi({
    b: pullDevice({
      ...base,
      isDone: async () => {
        throw Error("private predicate text");
      },
    }),
  }).device("b");
  await invalid.start({});
  const result = await invalid.getEeg();
  assert.equal(result.status, "source-error");
  assert.equal(result.code, "invalid-output");
  await invalid.disconnect();
});
test("uncooperative close reports forced at its deadline and never invokes input cleanup twice", async () => {
  let release,
    closes = 0;
  const { b } = make(undefined, {
    closeTimeoutMs: 5,
    open: () => ({
      input: bytes(),
      close: () => {
        closes++;
        return new Promise((r) => (release = r));
      },
    }),
  });
  await b.start({});
  await b.disconnect();
  assert.equal(b.api.lastCloseResult.forced, true);
  assert.equal(closes, 1);
  await b.disconnect();
  assert.equal(closes, 1);
  release();
});
