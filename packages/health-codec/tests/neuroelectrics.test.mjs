import test from "node:test";
import assert from "node:assert/strict";
import {
  readNeuroelectricsInfo,
  readNeuroelectricsEasy,
  neuroelectricsDevice,
  neuroelectricsEeg,
  neuroelectricsMotion,
  neuroelectricsEvents,
  validateNeuroelectricsLayout,
} from "../dist/local/neuroelectrics.js";
import { createHealthApi } from "../dist/api/index.js";
import { infoText, easyText, layout } from "./fixtures/neuroelectrics.mjs";
const all = async (it) => {
  const a = [];
  for await (const v of it) a.push(v);
  return a;
};
const code = (c) => (e) => e.code === c;
const config = () => ({
  ...structuredClone(layout),
  info: readNeuroelectricsInfo(infoText),
});
async function* bytes(text, n = 7) {
  const b = new TextEncoder().encode(text);
  for (let at = 0; at < b.length; at += n) yield b.slice(at, at + n);
}

test("EASY all native columns, exact lexemes, sentinel, units and regressing source Unix clock survive", async () => {
  const [b] = await all(readNeuroelectricsEasy(easyText, config()));
  assert.equal(b.sampleCount, 3);
  assert.equal(b.columns.length, 8);
  assert.deepEqual(
    b.columns.map((c) => [...c.values]),
    [
      [1.25, -2500, 7],
      [-1, 200, 8],
      [1, 1, 4],
      [2, 2, 5],
      [3, 3, 6],
      [9.5, 10, 11],
      [0, 255, 255],
      [1724760000000, 1724760000002, 1724759999999],
    ],
  );
  assert.equal(b.rows[0].cells[0], "001.25");
  assert.equal(b.rows[1].cells[1], "2e2");
  const eeg = neuroelectricsEeg(b),
    motion = neuroelectricsMotion(b),
    events = neuroelectricsEvents(b);
  assert.strictEqual(eeg.channels[0].values, b.columns[0].values);
  assert.equal(eeg.unit, "nV");
  assert.equal(motion.sampleRateHz, 100);
  assert.strictEqual(motion.x, b.columns[2].values);
  assert.deepEqual(
    events.map((e) => [e.code.value, e.clock]),
    [
      [255, { kind: "utc-ms", timeMs: 1724760000002 }],
      [255, { kind: "utc-ms", timeMs: 1724759999999 }],
    ],
  );
});
test("stream every byte split, CRLF and absent final newline match complete memory source", async () => {
  const expected = await all(
    readNeuroelectricsEasy(easyText, config(), { batchSamples: 2 }),
  );
  for (const n of [1, 2, 3, 7, 31, 100])
    assert.deepEqual(
      await all(
        readNeuroelectricsEasy(bytes(easyText, n), config(), {
          batchSamples: 2,
        }),
      ),
      expected,
    );
  assert.deepEqual(
    expected.map((b) => [b.firstSample, b.sampleCount]),
    [
      [0, 2],
      [2, 1],
    ],
  );
});
test("all four explicit layouts retain additional columns without guessing", async () => {
  for (const motion of [false, true])
    for (const aux of [false, true]) {
      const l = {
        eeg: [{ label: "EEG" }],
        ...(motion ? { accelerometer: { unit: "mg" } } : {}),
        ...(aux ? { additional: { label: "external", unit: "opaque" } } : {}),
      };
      const nums = [
        1,
        ...(motion ? [2, 3, 4] : []),
        ...(aux ? [5] : []),
        6,
        1234,
      ];
      const [b] = await all(readNeuroelectricsEasy(nums.join("\t"), l));
      assert.deepEqual(
        b.columns.map((c) => c.values[0]),
        nums,
      );
      assert.equal(neuroelectricsMotion(b)?.unit, motion ? "mg" : undefined);
    }
});
test("signed/unsigned 32-bit native marker words remain exact, no held-level edge filtering", async () => {
  const markers = [
    -2147483648, -1, 0, 201, 202, 203, 204, 255, 4294967295, 4294967295,
  ];
  const [b] = await all(
    readNeuroelectricsEasy(markers.map((m, i) => `1\t${m}\t${i}`).join("\n"), {
      eeg: [{ label: "x" }],
    }),
  );
  assert.deepEqual(
    neuroelectricsEvents(b).map((e) => e.code.value),
    markers.filter((x) => x !== 0),
  );
});
test("INFO known scalars, all unknown sections/fields and full trigger descriptions survive", () => {
  const m = readNeuroelectricsInfo(new TextEncoder().encode(infoText));
  assert.equal(m.text, infoText);
  assert.equal(m.eegSamplingRateHz, 500);
  assert.equal(m.effectiveEegSamplingRateHz, 499.95);
  assert.equal(m.startTimestampMs, 1724760000000);
  assert.equal(m.montage[1].label, "C4");
  assert.equal(
    m.fields.find((f) => f.key === "Custom note").value,
    "keep:colon",
  );
  assert.match(m.text, /255\tdata loss/);
  assert.equal(m.filters.line, "OFF");
  const odd = readNeuroelectricsInfo(
    "constructor: untouched\n__proto__: untouched\n",
  );
  assert.equal(odd.fields.length, 2);
});
test("INFO duplicates, malformed declarations, invalid encoding and metadata budgets fail privately", () => {
  for (const s of [
    "EEG units: nV\nEEG units: nV",
    "EEG sampling rate: 500",
    "Channel 1: A\nChannel 1: B",
    "Accelerometer data: maybe",
    "Number of EEG channels: nope",
    "StartDate (firstEEGtimestamp): 9007199254740993",
  ])
    assert.throws(() => readNeuroelectricsInfo(s), code("format"));
  assert.throws(
    () => readNeuroelectricsInfo(Uint8Array.of(255)),
    code("format"),
  );
  assert.throws(
    () => readNeuroelectricsInfo(infoText, { maxBytes: 10 }),
    code("capacity"),
  );
});
test("layout facts cross-check only supplied metadata; labels are never invented", () => {
  for (const text of [
    "Number of EEG channels: 3",
    "EEG units: uV",
    "Accelerometer data: OFF",
    "Accelerometer units: mg",
    "Channel 1: Fz",
  ])
    assert.throws(
      () =>
        validateNeuroelectricsLayout({
          ...layout,
          info: readNeuroelectricsInfo(text),
        }),
      code("format"),
    );
  const c = config();
  c.info = { ...c.info, eegChannels: 99 };
  assert.equal(validateNeuroelectricsLayout(c).info.eegChannels, 2);
  assert.throws(
    () => validateNeuroelectricsLayout({ eeg: Array(1) }),
    code("input"),
  );
  assert.throws(
    () =>
      validateNeuroelectricsLayout({
        eeg: [{ label: "x" }],
        accelerometer: null,
      }),
    code("input"),
  );
});
test("every malformed row fails rather than being dropped, inferred or rounded", async () => {
  for (const row of [
    "1\t0",
    "1\t0\t1\t4",
    "NaN\t0\t1",
    "Inf\t0\t1",
    "1\t0.1\t1",
    "1\t4294967296\t1",
    "1\t0\t9007199254740993",
    "1\t0\t1.2",
    "\t0\t1",
    "1\t0\t1\n",
    "1\t0\t1\n\n",
  ]) {
    if (row === "1\t0\t1\n") continue;
    await assert.rejects(
      all(readNeuroelectricsEasy(row, { eeg: [{ label: "x" }] })),
      (e) => e.code === "format" || e.code === "capacity",
    );
  }
});
test("recording, row, source chunk, batch and cell limits are enforced", async () => {
  const simple = "1\t0\t1\n2\t0\t2";
  for (const options of [
    { maxBytes: 5 },
    { maxRows: 1 },
    { batchSamples: 10, maxBatchBytes: 128 },
  ])
    await assert.rejects(
      all(readNeuroelectricsEasy(simple, { eeg: [{ label: "x" }] }, options)),
      code("capacity"),
    );
  await assert.rejects(
    all(
      readNeuroelectricsEasy(
        bytes(simple, 20),
        { eeg: [{ label: "x" }] },
        { maxChunkBytes: 2 },
      ),
    ),
    code("capacity"),
  );
  await assert.rejects(
    all(
      readNeuroelectricsEasy("1".repeat(129) + "\t0\t1", {
        eeg: [{ label: "x" }],
      }),
    ),
    code("capacity"),
  );
});
test("in-memory bytes are owned across suspended reads; layout and emitted buffers are independent", async () => {
  const b = new TextEncoder().encode(easyText),
    c = config(),
    it = readNeuroelectricsEasy(b, c, { batchSamples: 1 });
  const first = (await it.next()).value;
  b.fill(0);
  c.eeg[0].label = "changed";
  const next = (await it.next()).value;
  assert.equal(next.columns[0].label, "C3");
  assert.equal(next.columns[0].values[0], -2500);
  next.columns[0].values.fill(42);
  assert.equal(first.columns[0].values[0], 1.25);
  await it.return();
});
test("demand-driven stream does not prefetch beyond a yielded batch and return closes upstream", async () => {
  let pulled = 0,
    returned = false;
  async function* source() {
    try {
      for (let i = 0; i < 5; i++) {
        pulled++;
        yield new TextEncoder().encode(`${i}\t0\t${i}\n`);
      }
    } finally {
      returned = true;
    }
  }
  const it = readNeuroelectricsEasy(
    source(),
    { eeg: [{ label: "x" }] },
    { batchSamples: 1 },
  );
  assert.equal(pulled, 0);
  await it.next();
  assert.equal(pulled, 1);
  await it.return();
  assert.equal(returned, true);
});
test("abort and source faults close the iterator without exposing source error messages", async () => {
  const a = new AbortController();
  a.abort();
  await assert.rejects(
    all(readNeuroelectricsEasy(easyText, layout, { signal: a.signal })),
    code("aborted"),
  );
  const b = new AbortController(),
    it = readNeuroelectricsEasy(bytes(easyText), layout, {
      batchSamples: 1,
      signal: b.signal,
    });
  await it.next();
  b.abort();
  await assert.rejects(it.next(), code("aborted"));
  async function* broken() {
    throw Error("private participant path");
  }
  await assert.rejects(
    all(readNeuroelectricsEasy(broken(), layout)),
    (e) => e.code === "format" && !e.message.includes("private"),
  );
});
test("integer marker/clock lexemes cannot round into valid words; byte and text sources share ASCII policy", async () => {
  for (const text of [
    "1\t0\t1.000000000000000001",
    "1\t0.00000000000000000001\t1",
    "1\t0\t1e3",
    "\u00a01\t0\t1",
  ]) {
    await assert.rejects(
      all(readNeuroelectricsEasy(text, { eeg: [{ label: "x" }] })),
      code("format"),
    );
    await assert.rejects(
      all(
        readNeuroelectricsEasy(new TextEncoder().encode(text), {
          eeg: [{ label: "x" }],
        }),
      ),
      code("format"),
    );
    await assert.rejects(
      all(readNeuroelectricsEasy(bytes(text), { eeg: [{ label: "x" }] })),
      code("format"),
    );
  }
});
test("common getters replay first batch and finite streams preserve raw data under the same lexicon", async () => {
  let opened = 0;
  const board = createHealthApi({
    board: neuroelectricsDevice(config(), {
      open: () => {
        opened++;
        return bytes(easyText);
      },
      read: { batchSamples: 2 },
    }),
  }).device("board");
  await board.start({});
  assert.equal(opened, 0);
  const eeg = await board.getEeg(),
    motion = await board.getAccelerometer(),
    events = await board.getEvents();
  assert.equal(eeg.status, "ok");
  assert.equal(motion.status, "ok");
  assert.equal(events.status, "ok");
  assert.deepEqual([...eeg.data.eeg.channels[0].values], [1.25, -2500]);
  assert.equal(events.data.events[0].code.value, 255);
  assert.equal(eeg.raw.layout.info.text, infoText);
  assert.equal(board.api.events(eeg.raw)[0].clock.timeMs, 1724760000002);
  const stream = await all(board.stream("eeg"));
  assert.deepEqual(
    stream.map((x) => x.raw.firstSample),
    [0, 2],
  );
  assert.equal(opened, 4);
  await board.disconnect();
  assert(!board.capabilities().read.includes("ppg"));
});
test("one common file operation owns the reader; cancellation releases it, disconnect aborts source", async () => {
  let signal;
  const definition = neuroelectricsDevice(config(), {
    open: (_input, s) => {
      signal = s;
      return bytes(easyText);
    },
    read: { batchSamples: 1 },
  });
  const ctl = new AbortController(),
    context = {
      source: { id: "test", handleId: "test", transport: "file" },
      signal: ctl.signal,
    };
  const { session } = await definition.setup({}, context);
  const ctx = { ...context, session };
  const it = definition.streams.eeg(undefined, ctx);
  await it.next();
  await assert.rejects(definition.getEvents(undefined, ctx), code("busy"));
  await it.return();
  assert.equal(signal.aborted, true);
  const r = await definition.getEvents(undefined, ctx);
  assert.equal(r.raw.firstSample, 0);
  const another = definition.streams.eeg(undefined, ctx);
  await another.next();
  await definition.disconnect(ctx);
  assert.equal(signal.aborted, true);
  await assert.rejects(another.next(), code("aborted"));
  await definition.setup({}, context);
});
test("capabilities reflect explicit motion layout; raw motion cannot appear through an omitted getter", async () => {
  const board = createHealthApi({
    board: neuroelectricsDevice(
      { eeg: [{ label: "x" }] },
      { open: () => "1\t0\t1234" },
    ),
  }).device("board");
  assert(!board.capabilities().read.includes("accelerometer"));
  await board.start({});
  assert.equal((await board.getEeg()).status, "ok");
  await board.disconnect();
});

test("late open and pre-read validation failures close owned sources exactly once", async () => {
  for (const lateAbort of [true, false]) {
    let resolve,
      opened = false,
      returns = 0,
      pulls = 0;
    const source = {
      [Symbol.asyncIterator]() {
        return {
          async next() {
            pulls++;
            return { done: true };
          },
          async return() {
            returns++;
            return { done: true };
          },
        };
      },
    };
    const d = neuroelectricsDevice(
      { eeg: [{ label: "x" }] },
      {
        open: () => {
          opened = true;
          return new Promise((r) => {
            resolve = r;
          });
        },
        ...(lateAbort ? {} : { read: { batchSamples: 0 } }),
      },
    );
    const ctl = new AbortController(),
      ctx = {
        source: { id: "x", handleId: "x", transport: "file" },
        signal: ctl.signal,
      };
    const { session } = await d.setup({}, ctx),
      get = d.getEeg(undefined, { ...ctx, session });
    assert(opened);
    if (lateAbort) ctl.abort();
    resolve(source);
    await assert.rejects(get, code(lateAbort ? "aborted" : "input"));
    assert.equal(pulls, 0);
    assert.equal(returns, 1);
  }
});
