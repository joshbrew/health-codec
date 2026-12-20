import test from "node:test";
import assert from "node:assert/strict";
import {
  parseWfdbHeader,
  openWfdb,
  decodeWfdbSamples,
  wfdbPhysical,
  wfdbFrameTime,
  readWfdbAnnotations,
  wfdbDevice,
  WfdbError,
} from "../dist/files/wfdb.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  text,
  pack,
  record,
  cat,
  annWord,
  annSkip,
  aux,
} from "./fixtures/wfdb.mjs";
const error = (code) => (e) => e instanceof WfdbError && e.code === code;
test('compound physical units in real IMU headers preserve internal slashes', () => {
  const h = parseWfdbHeader(text('imu 2 500 10\nimu.dat 212 468.993448448664(11)/deg/s 12 0 267 41095 0 g_x\nimu.dat 212 2(0)/m/s^2 12 0 0 0 0 a_x\n'));
  assert.equal(h.signals[0].unit, 'deg/s');assert.equal(h.signals[1].unit, 'm/s^2');
  assert.equal(h.signals[0].gain, 468.993448448664);assert.equal(h.signals[0].baseline, 11);
});
test("native lexical header/default/calibration/comment preservation", () => {
  const b = text(
      "# before\nsample 1 3.6e2/1000(42) 2 12:34:56.25 24/10/2026\nfile.dat 212x2:3+16 200(-7)/mV 12 1024 99 -1 0 Lead  I\n# after\nextra line\n",
    ),
    h = parseWfdbHeader(b);
  b.fill(0);
  assert.equal(h.frameRateHz, 360);
  assert.equal(h.counterFrequencyHz, 1000);
  assert.equal(h.baseCounter, 42);
  assert.equal(h.frames, 2n);
  assert.equal(h.signals[0].baseline, -7);
  assert.equal(h.signals[0].byteOffset, 16n);
  assert.equal(h.signals[0].skewSamples, 3);
  assert.equal(h.signals[0].samplesPerFrame, 2);
  assert.equal(h.comments[1].info, true);
  assert.deepEqual(h.extraLines, ["extra line"]);
  assert.equal(h.baseDate, "24/10/2026");
  assert.deepEqual(wfdbFrameTime(h, 1n), { numerator: 1n, denominator: 360n });
});
test("missing gain remains uncalibrated,defaults are explicit,zero signal header is legal", () => {
  const h = parseWfdbHeader(text("none 1\nnone.dat 8\n"));
  assert.equal(h.frameRateHz, 250);
  assert.equal(h.frameRateDefaulted, true);
  assert.equal(h.signals[0].gain, null);
  assert.equal(h.signals[0].adcResolution, 10);
  assert.equal(h.signals[0].unit, undefined);
  assert.equal(parseWfdbHeader(text("annotations 0 100 0\n")).frames, null);
});
for (const format of [16, 24, 32, 61, 80, 160, 212, 310, 311])
  test(
    "source-exact packed scalars and ranged multiplex decode " + format,
    async () => {
      const bad = {
          16: -32768,
          24: -8388608,
          32: -2147483648,
          61: -32768,
          80: -128,
          160: -32768,
          212: -2048,
          310: -512,
          311: -512,
        }[format],
        values = [bad, -3, 0, 1, 20, 50, 4, 7],
        input = record({ format, values, offset: 5 }),
        c = await openWfdb(input);
      assert.deepEqual(
        [...decodeWfdbSamples(pack(values, format), format, values.length)],
        values,
      );
      const b = await c.readSignals({ startFrame: 1n, frameCount: 2 }),
        p = b.parts[0];
      assert.deepEqual([...p.channels[0].digital], [0, 20]);
      assert.deepEqual([...p.channels[1].digital], [1, 50]);
      assert.ok(p.raw[0].offset >= 5);
      const first = (await c.readSignals({ frameCount: 1 })).parts[0]
        .channels[0];
      assert.equal(first.digital[0], bad);
      assert.equal(first.valid[0], 0);
      assert.ok(Number.isNaN(wfdbPhysical(first).values[0]));
      assert.ok((await c.verifyChecksums()).every((v) => v.status === "match"));
      await c.close();
    },
  );
test("format8 differential state is per channel and per samples-per-frame,with bounded seeking", async () => {
  const input = record({
    format: 8,
    values: [0, 1, 0, 2, 3, 4, 5, -2, 3],
    spf: [2, 1],
  });
  input.header = text(
    "synthetic 2 100 3\nsynthetic.dat 8x2 200(0)/mV 10 0 10 0 0 A\nsynthetic.dat 8 200(0)/mV 10 0 100 0 0 B\n",
  );
  const c = await openWfdb(input, { maxReplayBytes: 3 });
  const a = (await c.readSignals({ frameCount: 1 })).parts[0];
  assert.deepEqual([...a.channels[0].digital], [10, 11]);
  assert.deepEqual([...a.channels[1].digital], [100]);
  const b = (await c.readSignals({ startFrame: 1n, frameCount: 2 })).parts[0];
  assert.deepEqual([...b.channels[0].digital], [13, 16, 21, 19]);
  assert.deepEqual([...b.channels[1].digital], [104, 107]);
  await assert.rejects(
    c.readSignals({ startFrame: 2n, frameCount: 1 }),
    error("seek"),
  );
  await c.close();
});
test("unequal rates,stored skew and native physical calibration are explicit", async () => {
  const c = await openWfdb(
      record({ values: [1, 2, 11, 3, 4, 12], spf: [2, 1], skew: [1, 0] }),
    ),
    p = (await c.readSignals({ frameCount: 2 })).parts[0];
  assert.deepEqual([...p.channels[0].digital], [1, 2, 3, 4]);
  assert.equal(p.channels[0].sampleRateHz, 500);
  assert.equal(p.channels[0].alignment, "stored");
  assert.equal(p.channels[0].signal.skewSamples, 1);
  assert.deepEqual([...wfdbPhysical(p.channels[1]).values], [0.01, 0.02]);
});
test("uncalibrated zero gain is never silently normalised", async () => {
  const c = await openWfdb(record({ gains: ["0", "0"] })),
    ch = (await c.readSignals({ frameCount: 1 })).parts[0].channels[0];
  assert.equal(wfdbPhysical(ch).calibrated, false);
  assert.ok(Number.isNaN(wfdbPhysical(ch).values[0]));
  assert.equal(wfdbPhysical(ch, { useConventionalGain: true }).gain, 200);
});
test("null signals carry a validity mask and no fabricated source file", async () => {
  const c = await openWfdb({
      header: text("nulls 1 100 3\n~ 0 0 0 0 0 0 0 Missing\n"),
    }),
    p = (await c.readSignals({ frameCount: 3 })).parts[0];
  assert.deepEqual([...p.channels[0].valid], [0, 0, 0]);
  assert.equal(p.raw.length, 0);
  assert.equal((await c.verifyChecksums())[0].status, "not-applicable");
});
test("unknown length requires an explicit finite bound and cannot claim header checksum verification", async () => {
  const r = record();
  r.header = text("synthetic 2 250 0\n" + r.lines.slice(1).join("\n") + "\n");
  delete r.frames;
  await assert.rejects(openWfdb(r), error("input"));
  const c = await openWfdb({ ...r, frames: 4n });
  assert.equal((await c.verifyChecksums())[0].status, "length-unspecified");
});
test("fixed multi-segment ranges retain changing file formats and repeated segments", async () => {
  const a = record({ name: "a", format: 16 }),
    b = record({ name: "b", format: 212 }),
    c = await openWfdb({
      header: text("root/3 2 250 12\na 4\nb 4\na 4\n"),
      segments: { a, b },
    }),
    out = await c.readSignals({ startFrame: 3n, frameCount: 6 });
  assert.deepEqual(
    out.parts.map((p) => p.frameCount),
    [1, 4, 1],
  );
  assert.deepEqual(
    out.parts.map((p) => p.recordName),
    ["a", "b", "a"],
  );
  assert.equal(out.parts[2].localStartFrame, 0n);
});
test("variable layouts and gaps remain separate native parts,without calibration rewriting", async () => {
  const a = record({ name: "a" }),
    b = record({ name: "b", gains: ["400(9)/uV", "100(10)/uV"] }),
    layout = {
      header: text(
        "layout 2 250 0\n~ 0 200(0)/mV 16 0 0 0 0 A\n~ 0 100(10)/uV 16 0 0 0 0 B\n",
      ),
    },
    c = await openWfdb({
      header: text("root/4 2 250 10\nlayout 0\na 4\n~ 2\nb 4\n"),
      segments: { layout, a, b },
    }),
    out = await c.readSignals({ startFrame: 3n, frameCount: 4 });
  assert.equal(c.manifest.layout, "variable");
  assert.deepEqual(
    out.parts.map((p) => p.kind),
    ["signals", "gap", "signals"],
  );
  assert.equal(out.parts[2].channels[0].signal.gain, 400);
  assert.equal(out.parts[2].channels[0].signal.baseline, 9);
});
for (const [name, mutate, code] of [
  ["missing file", (r) => (r.files = {}), "missing"],
  [
    "short file",
    (r) => (r.files["synthetic.dat"] = new Uint8Array(1)),
    "truncated",
  ],
  [
    "unsupported FLAC",
    (r) =>
      (r.header = text(
        r.lines.join("\n").replaceAll(".dat 16 ", ".dat 516 ") + "\n",
      )),
    "unsupported",
  ],
])
  test("explicit source boundary " + name, async () => {
    const r = record();
    mutate(r);
    await assert.rejects(openWfdb(r), error(code));
  });
test("filename references are inert and exact-map only", async () => {
  const r = record();
  r.header = text(
    r.lines.join("\n").replaceAll("synthetic.dat", "../../secret.dat") + "\n",
  );
  await assert.rejects(openWfdb(r), error("missing"));
});
test("bad grouping and mismatched fixed layouts fail explicitly", async () => {
  const r = record();
  r.header = text(
    r.lines.join("\n").replace("synthetic.dat 16 100", "synthetic.dat 61 100") +
      "\n",
  );
  await assert.rejects(openWfdb(r), error("format"));
  const a = record({ name: "a" }),
    b = record({ name: "b", gains: ["201", "100(10)/uV"] });
  await assert.rejects(
    openWfdb({
      header: text("root/2 2 250 8\na 4\nb 4\n"),
      segments: { a, b },
    }),
    error("format"),
  );
});
test("byte budgets reject before source reads or allocation and empty requests are inert", async () => {
  let reads = 0;
  const r = record(),
    bytes = r.files["synthetic.dat"];
  r.files["synthetic.dat"] = {
    size: bytes.length,
    async read(o, n) {
      reads++;
      return bytes.slice(o, o + n);
    },
  };
  const c = await openWfdb(r, { maxReadBytes: 10 });
  await assert.rejects(c.readSignals({ frameCount: 4 }), error("bounds"));
  assert.equal(reads, 0);
  assert.equal(
    (await c.readSignals({ startFrame: 1n, frameCount: 0 })).parts.length,
    0,
  );
  assert.equal(reads, 0);
});
test("owned bytes and separate checksum pass detect corruption without hiding a range read", async () => {
  const r = record();
  r.files["synthetic.dat"][0] = 42;
  const c = await openWfdb(r);
  assert.equal(
    (await c.readSignals({ frameCount: 1 })).parts[0].channels[0].digital[0],
    42,
  );
  assert.equal((await c.verifyChecksums())[0].status, "mismatch");
});
test("one pending operation,active timeout and explicit close fence a noncooperative source", async () => {
  const r = record();
  let n = 0;
  const bytes = r.files["synthetic.dat"];
  r.files["synthetic.dat"] = {
    size: bytes.length,
    async read() {
      n++;
      return new Promise(() => {});
    },
  };
  const c = await openWfdb(r, { timeoutMs: 10 }),
    p = c.readSignals({ frameCount: 1 });
  await assert.rejects(c.readSignals({ frameCount: 1 }), error("busy"));
  await assert.rejects(p, error("timeout"));
  assert.equal(c.closed, true);
  assert.equal(n, 1);
});
test("annotation pseudo fields,persistent channel/num,subtype reset and exact SKIP clocks", async () => {
  const data = cat(
      annWord(1, 10),
      annWord(60, 255),
      annWord(61, 254),
      annWord(62, 7),
      aux("odd"),
      annSkip(5000),
      annWord(5, 4),
      annWord(1, 3),
      annWord(0),
    ),
    events = await Array.fromAsync(readWfdbAnnotations(data));
  assert.equal(events.length, 4);
  assert.equal(events[0].sample, 10n);
  assert.equal(events[0].subtype, -2);
  assert.equal(events[0].num, -1);
  assert.equal(events[0].auxiliary[0].latin1, "odd");
  assert.equal(events[1].sample, 5014n);
  assert.equal(events[1].channel, 7);
  assert.equal(events[1].subtype, 0);
  assert.equal(events[2].sample, 5017n);
  assert.equal(events[3].complete, true);
});
test("source frequency/custom notes/links are retained without rewriting samples or fetching", async () => {
  const data = cat(
      annWord(22),
      aux("## time resolution: 500.0"),
      annSkip(-1),
      annWord(0, 1),
      annWord(36, 10),
      aux("https://example.invalid/data"),
      annWord(0),
    ),
    events = await Array.fromAsync(readWfdbAnnotations(data));
  assert.equal(events[0].declaredTimeResolutionHz, 500);
  assert.equal(events[1].code, 0);
  assert.equal(events[2].sample, 10n);
  assert.equal(events[2].auxiliary[0].latin1, "https://example.invalid/data");
});
test("annotation initial SKIP,signed long extension and unknown native codes", async () => {
  const events = await Array.fromAsync(
    readWfdbAnnotations(
      cat(
        annSkip(2147483647),
        annSkip(2147483647),
        annWord(48, 1),
        annWord(55, 2),
        annWord(0),
      ),
    ),
  );
  assert.equal(events[0].sample, 4294967295n);
  assert.equal(events[1].code, 55);
});
for (const [name, data, options, code] of [
  ["missing EOF", annWord(1, 2), {}, "truncated"],
  ["odd file", new Uint8Array([1]), {}, "truncated"],
  [
    "AUX truncation",
    cat(annWord(1), annWord(63, 7), new Uint8Array(2)),
    {},
    "truncated",
  ],
  ["bad SKIP", cat(annWord(59, 1), new Uint8Array(4)), {}, "format"],
  ["orphan pseudo", cat(annWord(60, 1), annWord(0)), {}, "format"],
  ["nonzero trailing", cat(annWord(0), new Uint8Array([1, 0])), {}, "format"],
  [
    "record budget",
    cat(annWord(1), aux("x".repeat(31)), annWord(0)),
    { maxAnnotationBytes: 8 },
    "bounds",
  ],
])
  test("annotation boundary " + name, async () => {
    await assert.rejects(
      Array.fromAsync(readWfdbAnnotations(data, options)),
      error(code),
    );
  });
test("annotation AUX high bytes and padding are exact,UTF8 is not assumed", async () => {
  const bytes = cat(
      annWord(22),
      annWord(63, 1),
      new Uint8Array([255, 77]),
      annWord(0),
      new Uint8Array(4),
    ),
    events = await Array.fromAsync(readWfdbAnnotations(bytes));
  assert.equal(events[0].auxiliary[0].bytes[0], 255);
  assert.equal(events[0].auxiliary[0].padding, 77);
  assert.equal(events[1].trailingPaddingBytes, 4);
});
test("common events get/finite stream expose native range data and canonical api", async () => {
  const api = createHealthApi({
      file: wfdbDevice({
        open: async () => openWfdb(record()),
        batchFrames: 2,
      }),
    }),
    file = await api.start("file"),
    r = await file.getEvents({ startFrame: 1n, frameCount: 1 });
  assert.equal(r.status, "ok");
  assert.equal(r.data.events.parts[0].channels[0].digital[0], 2);
  assert.equal(file.specific, undefined);
  assert.ok(file.api.connection().readSignals);
  let frames = 0;
  for await (const reading of file.stream("events")) {
    frames += reading.data.events.frameCount;
  }
  assert.equal(frames, 4);
  await api.close();
});
for (const [format, values, length] of [
  [212, [-23], 2],
  [310, [-23], 2],
  [311, [-23], 2],
  [311, [-23, 45], 3],
])
  test(
    "minimal final packing bytes " + format + "/" + values.length,
    async () => {
      const r = record({ format, values, spf: [1] });
      r.files["synthetic.dat"] = r.files["synthetic.dat"].slice(0, length);
      const c = await openWfdb(r),
        b = await c.readSignals({ frameCount: values.length });
      assert.deepEqual([...b.parts[0].channels[0].digital], values);
    },
  );
test("SAB inputs and oversized byte offsets are rejected explicitly", async () => {
  assert.throws(
    () => decodeWfdbSamples(new Uint8Array(new SharedArrayBuffer(4)), 16, 2),
    error("input"),
  );
  const r = record();
  r.header = text(
    r.lines.join("\n").replaceAll(".dat 16 ", ".dat 16+9007199254740992 ") +
      "\n",
  );
  await assert.rejects(openWfdb(r), error("bounds"));
});
test("per-read cancellation fences delayed source completion and closes logical recording", async () => {
  const r = record(),
    bytes = r.files["synthetic.dat"];
  let finish;
  r.files["synthetic.dat"] = {
    size: bytes.length,
    read() {
      return new Promise((resolve) => (finish = resolve));
    },
  };
  const c = await openWfdb(r),
    controller = new AbortController(),
    p = c.readSignals({ frameCount: 1, signal: controller.signal });
  controller.abort();
  await assert.rejects(p, error("aborted"));
  finish(bytes.slice(0, 4));
  assert.equal(c.closed, true);
});
test("annotation raw ranges reconstruct the exact original stream and multiple AUX values survive", async () => {
  const data = cat(
      annSkip(50),
      annWord(22, 2),
      aux("one"),
      aux("two"),
      annSkip(4000),
      annWord(48, 7),
      annWord(0),
    ),
    events = await Array.fromAsync(readWfdbAnnotations(data));
  assert.deepEqual(cat(...events.map((e) => e.raw)), data);
  assert.equal(events[0].auxiliary.length, 2);
  assert.equal(events[1].sample, 4059n);
});
test("stream batch size adapts to native multirate output budgets", async () => {
  const api = createHealthApi({
      file: wfdbDevice({
        open: async () =>
          openWfdb(record({ values: [1, 2, 3, 4, 5, 6], spf: [3] }), {
            maxReadBytes: 100,
          }),
        batchFrames: 1024,
      }),
    }),
    file = await api.start("file");
  let count = 0;
  for await (const r of file.stream("events")) {
    assert.equal(r.data.events.frameCount, 1);
    count++;
  }
  assert.equal(count, 2);
  await api.close();
});
test("annotation source failures use fixed diagnostics and shared inputs are refused", async () => {
  await assert.rejects(
    Array.fromAsync(
      readWfdbAnnotations(new Uint8Array(new SharedArrayBuffer(2))),
    ),
    error("input"),
  );
  await assert.rejects(
    Array.fromAsync(
      readWfdbAnnotations({
        size: 2,
        async read() {
          throw Error("private path or data");
        },
      }),
    ),
    error("io"),
  );
  const h = parseWfdbHeader(text("r 0 250 0\n"));
  assert.throws(
    () => wfdbFrameTime({ ...h, frameRateText: "0" }, 0n),
    error("format"),
  );
});
