import test from "node:test";
import assert from "node:assert/strict";
import {
  parseClariusMetadata as metadata,
  parseClariusImu as imu,
  parseClariusTgcRecord as tgc,
  checkClariusMetadata,
  openClariusSidecar as open,
  clariusSidecarDevice,
} from "../dist/files/clarius.js";
import { createHealthApi } from "../dist/api/index.js";
const sample = (t = 9007199254740993n) =>
  `timestamp: ${t}\ngyroscope x: -0.5\ngyroscope y: 2\ngyroscope z: 3\naccelerometer x: 1\naccelerometer y: 0\naccelerometer z: -0.0\nmagnetometer x: 4\nmagnetometer y: 5\nmagnetometer z: 6\nroll: 0.1\npitch: 0.2\nyaw: 0.3\ntemperature: 27\norientation: {q0: 4, q1: 3, q2: 2, q3: 1}\nstationary: false\n`;
test("native metadata preserves quantity spellings,probe geometry,ROI,compound and unknown nested fields", () => {
  const raw = `software version: '13.1'\niso time/date: 2026-10-15T14:03:22+00:00\nprobe:\n  elements: 128\n  pitch: 300 µm\n  radius: 10 mm\nframes: 2\nframe rate: 11 Hz\nsampling rate: 60 MHz\nsize: {samples per line: 4, number of lines: 2, sample size: 2 bytes}\nlines:\n  - {rx element: 0, tx element: 1.5, angle: 0 °}\n  - {rx element: 0.5, tx element: 1.5, angle: 0 °}\ntgc: {0.00mm, 30.00dB}{40.00mm, 35.00dB}\ncompound:\n  {}\nroi: {start line: 0, end line: 1}\nfuture: {array: [1, true, null], label: "a: b # c"}\n`;
  const m = metadata(raw);
  assert.equal(m.raw, raw);
  assert.equal(m.native.probe.pitch, "300 µm");
  assert.equal(m.native.lines[1]["rx element"], 0.5);
  assert.equal(m.quantities["sampling rate"].value, 60);
  assert.equal(m.quantities["sampling rate"].unit, "MHz");
  assert.equal(m.nominalTgc[1].gain.value, 35);
  assert.equal(m.native.roi["end line"], 1);
  assert.deepEqual(m.native.future.array, [1, true, null]);
  assert.ok(Object.isFrozen(m.native.lines));
  assert.equal(Object.getPrototypeOf(m.native), null);
});
test("comments,quoted punctuation,apostrophes,plain dates,unknown scalar types and nonfinite native floats remain distinct", () => {
  const m = metadata(
    `date: 2026-11-01\nname: Clarius's probe\nlabel: 'it''s # raw' # comment\nquoted: "value: # text"\nfuture: {int: 9007199254740993, yes: YES, true: true, null: null}\n`,
  );
  assert.equal(m.native.date, "2026-11-01");
  assert.equal(m.native.name, "Clarius's probe");
  assert.equal(m.native.label, "it's # raw");
  assert.equal(m.native.quoted, "value: # text");
  assert.equal(m.native.future.int, 9007199254740993n);
  assert.equal(m.native.future.yes, "YES");
  const r = imu("timestamp: 0\ngyroscope x: .nan\naccelerometer z: -0\n");
  assert.ok(Number.isNaN(r.gyroscope.x));
  assert.ok(Object.is(r.accelerometer.z, -0));
});
test("IMU retains all Euler,temperature,stationary and q0..q3 fields without normalization or correction", () => {
  const r = imu(sample());
  assert.equal(r.timestampNs, 9007199254740993n);
  assert.equal(r.native.orientation.q0, 4);
  assert.equal(r.native.temperature, 27);
  assert.equal(r.native.stationary, false);
  assert.equal(r.native.roll, 0.1);
  assert.equal(r.accelerometer.x, 1);
  assert.equal(r.gyroscope.unit, "rad/s");
  assert.equal(r.accelerometer.unit, "g-normalized");
  assert.equal(r.magnetometer.unit, "unresolved");
  assert.equal(r.magnetometerUnitSource, "unresolved-source-conflict");
  assert.equal(r.native["magnetometer x"], 4);
  for (const unit of ["gauss", "earth-field-normalized"]) {
    const x = imu(sample(), { magnetometerUnit: unit });
    assert.equal(x.magnetometer.unit, unit);
    assert.equal(x.magnetometer.x, 4);
    assert.equal(x.magnetometerUnitSource, "caller");
  }
  const partial = imu("timestamp: -1\n");
  assert.equal(partial.timestampNs, -1n);
  assert.equal(partial.accelerometer.x, undefined);
});
test("known-field shape errors,duplicate keys,aliases,tags and multiline dialects reject visibly", () => {
  for (const raw of [
    "timestamp: 1.5",
    'timestamp: "1"',
    "timestamp: 1\nstationary: yes",
    "timestamp: 1\norientation: {q0: text}",
    "timestamp: 1\ngyroscope x: x",
    "timestamp: 1\ntimestamp: 2",
  ])
    assert.throws(() => imu(raw));
  for (const raw of [
    "a: 1\na: 2",
    "a: {x: 1, x: 2}",
    "a: &ref x",
    "a: *ref",
    "a: !exec x",
    "a: |\n  x",
    "a:\n\tb: 1",
    'a: "\\ud800"',
    "frames: -1",
    "lines: [3]",
    "probe: []",
    "roi: {start line: x}",
    "a: 1\n---\nb: 2",
  ])
    assert.throws(() => metadata(raw));
  const m = metadata("__proto__: {safe: true}\nconstructor: raw\n");
  assert.equal({}.safe, undefined);
  assert.equal(m.native.__proto__.safe, true);
});
test("explicit raw/metadata coherence checks only declared dimensions/counts and never derives rates or scan conversion", () => {
  const header = {
    id: 4,
    numFrames: 2,
    numScanLines: 2,
    numSamplesPerLine: 4,
    sampleSizeInBytes: 2,
  };
  const m = metadata(
    "frames: 2\nsize: {samples per line: 4, number of lines: 2, sample size: 2 bytes}\nlines: [{rx element: 0},{rx element: 1}]\nsampling rate: 60 MHz\nimaging depth: 40 mm\n",
  );
  assert.equal(checkClariusMetadata(header, m).checked.length, 5);
  assert.equal(m.quantities["sampling rate"].value, 60);
  assert.throws(() => checkClariusMetadata({ ...header, numFrames: 3 }, m), {
    code: "format",
  });
  assert.throws(
    () =>
      checkClariusMetadata(header, metadata("size: {sample size: 16 bits}")),
    { code: "unsupported" },
  );
  assert.deepEqual(
    checkClariusMetadata(header, metadata("future: true")).checked,
    [],
  );
});
test("TGC preserves exact timestamp,empty curves,point order,native units and original text", () => {
  const raw =
    "# note\r\ntimestamp: 18446744073709551615 {7.00mm, 15.70dB}{1cm, -0.0dB} \r\n";
  const r = tgc(raw);
  assert.equal(r.raw, raw);
  assert.equal(r.timestampNs, (1n << 64n) - 1n);
  assert.equal(r.curve[0].depth.raw, "7.00mm");
  assert.equal(r.curve[1].depth.unit, "cm");
  assert.ok(Object.is(r.curve[1].gain.value, -0));
  assert.deepEqual(tgc("timestamp: 0 ").curve, []);
  for (const text of [
    "timestamp: 1 {1mm 2dB}",
    "timestamp: 1 {1mm, 2dB} trailing",
    "timestamp: -1",
    "timestamp: 1\ntimestamp: 2",
  ])
    assert.throws(() => tgc(text));
});
test("document,line,node,depth,curve and option bounds reject without silent truncation", () => {
  for (const [s, o] of [
    ["a: é", { maxDocumentBytes: 4 }],
    ["a: long", { maxLineBytes: 3 }],
    ["a: {b: {c: 1}}", { maxDepth: 1 }],
    ["a: 1", { maxValues: 2 }],
  ])
    assert.throws(() => metadata(s, o), { code: "capacity" });
  assert.throws(() => tgc("timestamp: 1 {0mm, 1dB}", { maxValues: 1 }), {
    code: "capacity",
  });
  assert.throws(() => tgc("timestamp: 1", { maxDocumentBytes: 2 }), {
    code: "capacity",
  });
  assert.throws(
    () =>
      metadata("a: 1", {
        get maxValues() {
          throw Error("getter executed");
        },
      }),
    { code: "input" },
  );
  assert.throws(() => imu(sample(), { magnetometerUnit: "tesla" }), {
    code: "input",
  });
});
test("one-byte input ranges preserve BOM,multibyte UTF8,CRLF/CR/LF,document separators and EOF tail exactly", async () => {
  const text =
    "\uFEFF# µ\r\n" +
    sample(2n).replaceAll("\n", "\r\n") +
    "---\r" +
    sample(1n) +
    "---\n# tail\n";
  const c = await open("imu", new Blob([text]), { chunkBytes: 1 });
  let joined = "",
    n = 0;
  for (;;) {
    const r = await c.read();
    if (r.record) {
      joined += r.record.raw;
      n++;
    }
    if (r.done) {
      joined += r.tail ?? "";
      break;
    }
  }
  assert.equal(joined, text);
  assert.equal(n, 2);
  assert.equal(c.stats().cachedRecords, 0);
  await c.close();
});
test("TGC header count is checked at EOF,with empty curves and no nominal carry-forward", async () => {
  const c = await open(
    "tgc",
    "# curves\nframes: 2\n\ntimestamp: 10 {0mm, 2dB}\ntimestamp: 11 \n",
    { chunkBytes: 3 },
  );
  assert.equal(c.api.header(), undefined);
  assert.equal((await c.read()).record.curve.length, 1);
  assert.equal(c.api.header().native.frames, 2);
  assert.deepEqual((await c.read()).record.curve, []);
  assert.equal((await c.read()).done, true);
  await c.close();
  for (const s of ["frames: 2\ntimestamp: 1\n", "frames: 0\ntimestamp: 1\n"]) {
    const d = await open("tgc", s);
    await assert.rejects(
      async () => {
        for (;;) {
          if ((await d.read()).done) break;
        }
      },
      { code: "format" },
    );
    assert.equal(d.closed, true);
  }
});
test("metadata reads are finite;idle/paused IMU readers do not decode future records", async () => {
  const c = await open("metadata", "frames: 0\n");
  assert.equal((await c.read()).record.native.frames, 0);
  assert.equal((await c.read()).record, null);
  await c.close();
  let observed = 0;
  const d = await open("imu", sample() + "---\n" + sample(3n), {
    onRecord: () => {
      observed++;
    },
  });
  assert.equal(d.stats().bytesRead, 0);
  assert.equal((await d.read()).record.timestampNs, 9007199254740993n);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(observed, 1);
  assert.equal(d.stats().recordsRead, 1);
  await d.close();
  assert.equal(observed, 1);
});
test("awaited callback applies backpressure;concurrent/reentrant reads reject busy without closing the owner", async () => {
  let release;
  const block = new Promise((r) => (release = r));
  let c;
  c = await open("imu", sample(), {
    onRecord: async () => {
      await assert.rejects(c.read(), { code: "busy" });
      await block;
    },
  });
  const p = c.read();
  await new Promise((r) => setTimeout(r, 0));
  await assert.rejects(c.read(), { code: "busy" });
  assert.equal(c.closed, false);
  release();
  await p;
  await c.close();
});
test("callback deadlines and abort prevent late completion from resuming source I/O", async () => {
  const c = await open("imu", sample(), {
    onRecord: () => new Promise(() => {}),
    timeoutMs: 5,
    closeTimeoutMs: 5,
  });
  await assert.rejects(c.read(), { code: "deadline" });
  assert.equal((await c.close()).forced, true);
  const controller = new AbortController();
  let release;
  const d = await open("imu", sample() + "---\n" + sample(2n), {
    signal: controller.signal,
    onRecord: () => new Promise((r) => (release = r)),
    closeTimeoutMs: 5,
  });
  const p = d.read();
  await new Promise((r) => setTimeout(r, 0));
  controller.abort();
  await assert.rejects(p);
  release();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(d.closed, true);
  assert.equal(d.stats().recordsRead, 1);
});
test("source read budgets,malformed UTF8,short/shared ranges and record caps remain bounded", async () => {
  await assert.rejects(
    open(
      "imu",
      {
        size: 10,
        read: async () => {
          throw Error("should not read");
        },
      },
      { maxFileBytes: 1 },
    ),
    { code: "capacity" },
  );
  const c = await open("imu", Uint8Array.of(0xff, 10));
  await assert.rejects(c.read(), { code: "format" });
  for (const bytes of [
    new Uint8Array(1),
    new Uint8Array(new SharedArrayBuffer(2)),
  ]) {
    const d = await open("imu", { size: 2, read: async () => bytes });
    await assert.rejects(d.read(), { code: "truncated" });
  }
  const cap = await open("imu", sample() + "---\n" + sample(2n), {
    maxRecords: 1,
  });
  await cap.read();
  await assert.rejects(cap.read(), { code: "capacity" });
});
test("typed common getters expose only the selected sidecar offerings and retain concrete source tools", async () => {
  const bytes = new TextEncoder().encode(sample()),
    source = {
      size: bytes.length,
      read: async (o, n) => bytes.slice(o, o + n),
      nativeTool: () => 7,
    };
  let closes = 0;
  const def = clariusSidecarDevice("imu", {
      open: () => ({
        input: source,
        close: () => {
          closes++;
        },
      }),
    }),
    d = createHealthApi({ imu: def }).device("imu");
  await d.start({});
  const r = await d.getAccelerometer();
  assert.equal(r.status, "ok");
  assert.equal(r.data.accelerometer.unit, "g-normalized");
  assert.equal(r.raw.record.native.stationary, false);
  assert.equal(d.api.connection().api.source().nativeTool(), 7);
  assert.equal(def.getTemperature, undefined);
  await d.disconnect();
  assert.equal(closes, 1);
  const m = createHealthApi({
    meta: clariusSidecarDevice("metadata", {
      open: () => ({ input: "frames: 0\n" }),
    }),
  }).device("meta");
  await m.start({});
  assert.equal((await m.getProfile()).data.profile.native.frames, 0);
  await m.disconnect();
});
test("thousands of demanded IMU records keep no decoded history and stop exactly under the caller", async () => {
  const count = 4097,
    text = Array.from(
      { length: count },
      (_, i) => "timestamp: " + i + "\naccelerometer x: 1\n",
    ).join("---\n");
  const c = await open("imu", new Blob([text]), { chunkBytes: 127 });
  for (let i = 0; i < count; i++) {
    const r = await c.read();
    assert.equal(r.record.timestampNs, BigInt(i));
  }
  assert.equal((await c.read()).done, true);
  assert.equal(c.stats().recordsRead, count);
  assert.equal(c.stats().cachedRecords, 0);
  await c.close();
});
