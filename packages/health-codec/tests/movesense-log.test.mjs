import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Worker } from "node:worker_threads";
import {
  readMovesenseLog,
  decodeMovesenseHeatshrink,
  MovesenseError,
} from "../dist/local/movesense.js";

const enc = new TextEncoder(),
  head = enc.encode("SBEM0112");
const cat = (...arrays) => Uint8Array.from(arrays.flatMap((a) => [...a]));
const word = (n, width) =>
  n < 255
    ? [n]
    : [
        255,
        ...Array.from(
          { length: width },
          (_, i) => Math.floor(n / 2 ** (8 * i)) & 255,
        ),
      ];
const chunk = (id, body) => cat(word(id, 2), word(body.length, 4), body);
const desc = (id, text) =>
  chunk(0, cat([id & 255, id >> 8], enc.encode(text + "\0")));
const file = (...chunks) => cat(head, ...chunks);
const parse = (b, opts) => [...readMovesenseLog(b, opts)];
const data = (b, opts) => parse(b, opts).filter((e) => e.kind === "data");
const error = (code) => (e) => e instanceof MovesenseError && e.code === code;
const fixture = JSON.parse(
  await readFile(
    new URL("./fixtures/movesense-logs.json", import.meta.url),
    "utf8",
  ),
);

test("public Movesense reference fragments retain all descriptor fields, native offsets and exact expected values", () => {
  for (const f of fixture.files) {
    const bytes = Uint8Array.from(Buffer.from(f.inputHex, "hex"));
    const entries = parse(
      bytes,
      f.descriptorsHex
        ? { descriptors: Uint8Array.from(Buffer.from(f.descriptorsHex, "hex")) }
        : {},
    );
    const readings = entries.filter((e) => e.kind === "data");
    assert.equal(readings.length, 3, f.file);
    assert.ok(
      readings.every((e) => e.data.status === "decoded"),
      f.file,
    );
    assert.deepEqual(
      readings.map((e) =>
        e.data.fields
          .filter(
            (f) =>
              f.kind === "value" && !f.descriptor.path?.startsWith("+Samples"),
          )
          .map((f) =>
            typeof f.value === "bigint" ? Number(f.value) : f.value,
          ),
      ),
      f.expectedValues,
      f.file + " independent reference values",
    );
    for (const e of readings) {
      assert.deepEqual(
        bytes.subarray(e.raw.offset, e.raw.offset + e.raw.header.length),
        e.raw.header,
      );
      assert.deepEqual(
        bytes.subarray(
          e.raw.offset + e.raw.header.length,
          e.raw.offset + e.raw.header.length + e.raw.payload.length,
        ),
        e.raw.payload,
      );
      assert.equal(
        e.data.fields.reduce((n, f) => n + f.byteLength, 0),
        e.raw.payload.length,
      );
    }
    if (f.file === "AlgoECGRR.sbem")
      assert.equal(
        readings[1].data.fields.find((f) =>
          f.descriptor.path.endsWith(".amplitude"),
        ).validity,
        "native-null",
      );
    if (f.file === "MeasECGmV.sbem") {
      const scaled = readings[1].data.fields.find(
        (f) => f.descriptor.modifier && f.rawValue !== 0,
      );
      assert.equal(scaled.value, scaled.rawValue * 0.001);
      assert.equal(scaled.descriptor.format, "int16");
    }
    if (f.file === "MeasHR.sbem")
      assert.equal(
        readings[1].data.fields.filter((f) =>
          f.descriptor.path.endsWith(".rrData"),
        ).length,
        1,
      );
    if (f.file === "IMU_measurement.sbem")
      assert.ok(
        readings[1].data.fields.some((f) =>
          f.descriptor.path.includes("ArrayMagn"),
        ),
      );
  }
});
test("independent C encoder vectors decode with exact supplied window/lookahead and bounded output", () => {
  for (const f of fixture.compression) {
    const input = Buffer.from(f.inputHex, "hex"),
      expected = Buffer.from(f.outputHex, "hex"),
      snapshot = Buffer.from(input);
    assert.deepEqual(
      decodeMovesenseHeatshrink(input, {
        ...f,
        maxOutputBytes: expected.length,
        expectedOutputBytes: expected.length,
      }),
      Uint8Array.from(expected),
    );
    assert.deepEqual(input, snapshot);
  }
});
test("SBEM versions, true 0xff escaped IDs/uint32 lengths, nonzero views and 0xad direct IDs", () => {
  const b = new Uint8Array(256);
  for (let i = 0; i < 256; i++) b[i] = i;
  const encoded = file(chunk(173, [7]), chunk(260, b));
  const padded = cat([9, 9], encoded, [8, 8]);
  const entries = data(padded.subarray(2, -2));
  assert.equal(entries[0].data.id, 173);
  assert.equal(entries[1].data.id, 260);
  assert.deepEqual(entries[1].raw.payload, b);
  assert.equal(
    data(cat(enc.encode("SBEM0103"), chunk(1, [0])))[0].raw.version,
    "SBEM0103",
  );
  assert.throws(
    () => parse(cat(enc.encode("SBEM9999"), chunk(1, []))),
    error("unsupported"),
  );
});
test("separate descriptor stream resolves groups/repeated IDs without injecting descriptor paths into objects", () => {
  const descriptors = file(
    desc(1, "<PTH>__proto__.constructor\n<FRM>uint16"),
    desc(2, "<GRP>1,1"),
  );
  const entries = data(file(chunk(2, [1, 0, 2, 0])), { descriptors });
  assert.deepEqual(
    entries[0].data.fields.map((f) => f.value),
    [1, 2],
  );
  assert.equal({}.polluted, undefined);
  assert.throws(
    () => parse(file(chunk(1, [0])), { descriptors: file(chunk(1, [])) }),
    error("format"),
  );
});
test("all fixed primitives retain signedness, bigint precision, nonfinite values, boolean and float32 sentinel rounding", () => {
  const formats = [
    "int8",
    "uint8",
    "int16",
    "uint16",
    "int32",
    "uint32",
    "int64",
    "uint64",
    "float32",
    "float64",
    "bool",
  ];
  const payload = new Uint8Array(43),
    v = new DataView(payload.buffer);
  v.setInt8(0, -128);
  v.setUint8(1, 255);
  v.setInt16(2, -32768, true);
  v.setUint16(4, 65535, true);
  v.setInt32(6, -2147483648, true);
  v.setUint32(10, 4294967295, true);
  v.setBigInt64(14, -(2n ** 63n), true);
  v.setBigUint64(22, 2n ** 64n - 1n, true);
  v.setFloat32(30, NaN, true);
  v.setFloat64(34, Infinity, true);
  v.setUint8(42, 1);
  const result = data(
    file(
      ...formats.map((f, i) => desc(i + 1, `<PTH>Native.${i}\n<FRM>${f}`)),
      desc(20, "<GRP>" + formats.map((_, i) => i + 1).join(",")),
      chunk(20, payload),
    ),
  )[0].data.fields;
  assert.deepEqual(
    result.map((f) => f.rawValue),
    [
      -128,
      255,
      -32768,
      65535,
      -2147483648,
      4294967295,
      -(2n ** 63n),
      2n ** 64n - 1n,
      NaN,
      Infinity,
      true,
    ],
  );
  assert.equal(result[8].validity, "nonfinite");
  assert.equal(result[9].validity, "nonfinite");
  const p = new Uint8Array(4);
  new DataView(p.buffer).setFloat32(0, -99999999999, true);
  assert.equal(
    data(
      file(
        desc(1, "<PTH>Amplitude\n<FRM>float32,nillable=-99999999999.0"),
        chunk(1, p),
      ),
    )[0].data.fields[0].value,
    null,
  );
  assert.throws(
    () => parse(file(desc(1, "<PTH>Flag\n<FRM>bool"), chunk(1, [2]))),
    error("format"),
  );
});
test("safe decode scaling, unknown expressions and exact64-bit values never execute or silently round", () => {
  globalThis.__movesenseLogExecuted = false;
  const modifiers = [
    "x*0.001,roundf(y*1000)",
    "x/2,y*2",
    "x+2,y-2",
    "x-2,y+2",
    "x;globalThis.__movesenseLogExecuted=true,y",
    "x/0,y",
    "x*NaN,y",
  ];
  for (const [i, mod] of modifiers.entries()) {
    const f = data(
      file(desc(1, `<PTH>X\n<FRM>int16\n<MOD>${mod}`), chunk(1, [10, 0])),
    )[0].data.fields[0];
    assert.equal(f.rawValue, 10);
    if (i < 4) assert.equal(f.value, [0.01, 5, 12, 8][i]);
    else {
      assert.equal(f.value, undefined);
      assert.equal(f.validity, "unsupported-conversion");
    }
  }
  assert.equal(globalThis.__movesenseLogExecuted, false);
  delete globalThis.__movesenseLogExecuted;
  assert.equal(
    data(
      file(
        desc(1, "<PTH>X\n<FRM>uint8\n<MOD>x , arbitrary encoding text"),
        chunk(1, [7]),
      ),
    )[0].data.fields[0].value,
    7,
  );
  const exact = new Uint8Array(8);
  new DataView(exact.buffer).setBigUint64(0, 2n ** 60n, true);
  const f = data(
    file(desc(1, "<PTH>X\n<FRM>uint64\n<MOD>x*0.001,y"), chunk(1, exact)),
  )[0].data.fields[0];
  assert.equal(f.rawValue, 2n ** 60n);
  assert.equal(f.value, undefined);
});
test("terminal NUL UTF8 strings are decoded only with unambiguous final-leaf framing", () => {
  assert.equal(
    data(
      file(
        desc(1, "<PTH>Name\n<FRM>utf8"),
        chunk(1, enc.encode("fixture ✓\0")),
      ),
    )[0].data.fields[0].value,
    "fixture ✓",
  );
  for (const bytes of [
    [1, 2],
    [0xc0, 0],
    [65, 0, 66, 0],
  ])
    assert.throws(
      () => parse(file(desc(1, "<PTH>Name\n<FRM>utf8"), chunk(1, bytes))),
      error("format"),
    );
  assert.throws(
    () =>
      parse(
        file(
          desc(1, "<PTH>Name\n<FRM>utf8"),
          desc(2, "<PTH>N\n<FRM>uint8"),
          desc(3, "<GRP>1,2"),
          chunk(3, [65, 0, 2]),
        ),
      ),
    error("unsupported"),
  );
});
test("unknown IDs/formats are explicit raw-only results and cannot create partial interpreted data", () => {
  const entries = data(
    file(
      chunk(99, [1, 2]),
      desc(1, "<PTH>D\n<FRM>duint16"),
      desc(2, "<PTH>V\n<FRM>uint8"),
      desc(3, "<GRP>2,1"),
      chunk(3, [1, 2, 3]),
    ),
  );
  assert.equal(entries[0].data.status, "unknown-descriptor");
  assert.equal(entries[1].data.status, "unsupported-format");
  assert.deepEqual(entries[1].data.fields, []);
  assert.throws(
    () => parse(file(desc(1, "<PTH>V\n<FRM>uint16"), chunk(1, [1]))),
    error("format"),
  );
  assert.throws(
    () => parse(file(desc(1, "<PTH>V\n<FRM>uint8"), chunk(1, [1, 2]))),
    error("format"),
  );
});
test("descriptor order, forward references, identical repeats, conflicting revisions and cycles are explicit", () => {
  assert.equal(
    data(
      file(desc(3, "<GRP>1"), desc(1, "<PTH>A\n<FRM>uint8"), chunk(3, [7])),
    )[0].data.fields[0].value,
    7,
  );
  const d = desc(1, "<PTH>A\n<FRM>uint8");
  assert.equal(data(file(d, d, chunk(1, [7])))[0].data.fields[0].value, 7);
  assert.throws(
    () => parse(file(d, desc(1, "<PTH>B\n<FRM>uint8"))),
    error("integrity"),
  );
  assert.throws(
    () => parse(file(desc(1, "<GRP>2"), desc(2, "<GRP>1"), chunk(1, []))),
    error("format"),
  );
  assert.throws(
    () => parse(file(desc(1, "<PTH>A\n<FRM>uint8\n<FRM>int8"))),
    error("unsupported"),
  );
});
test("all truncated native chunk headers/payloads fail without treating missing bytes as EOF", () => {
  const b = file(chunk(300, new Uint8Array(256)));
  for (let i = 9; i < b.length; i++)
    assert.throws(() => parse(b.subarray(0, i)), undefined, `prefix ${i}`);
  assert.throws(() => parse(file(chunk(65535, []))), error("format"));
});
test("input/chunk/count/descriptor/expanded-group limits and shared buffers reject visibly", () => {
  const d = desc(1, "<PTH>A\n<FRM>uint8"),
    b = file(d, desc(2, "<GRP>1,1"), chunk(2, [1, 2]));
  for (const options of [
    { maxInputBytes: 8 },
    { maxChunkBytes: 2 },
    { maxChunks: 1 },
    { maxDescriptors: 1 },
    { maxDescriptorBytes: 2 },
    { maxFields: 1 },
  ])
    assert.throws(() => parse(b, options), error("capacity"));
  for (const options of [
    { maxFields: 0 },
    { maxChunks: NaN },
    { maxInputBytes: Infinity },
  ])
    assert.throws(() => parse(b, options), error("input"));
  assert.throws(
    () => parse(new Uint8Array(new SharedArrayBuffer(8))),
    error("input"),
  );
  const deep = [];
  for (let i = 1; i <= 35; i++)
    deep.push(desc(i, i === 35 ? "<PTH>A\n<FRM>uint8" : `<GRP>${i + 1}`));
  assert.throws(() => parse(file(...deep, chunk(1, [1]))), error("capacity"));
});
test("array markers retain zero-width positions and malformed nesting does not fabricate an object tree", () => {
  const d = [
    desc(1, "<PTH>["),
    desc(2, "<PTH>A\n<FRM>uint8"),
    desc(3, "<PTH>]"),
  ];
  const f = data(file(...d, desc(4, "<GRP>1,2,2,3"), chunk(4, [5, 6])))[0].data
    .fields;
  assert.deepEqual(
    f.map((x) => [x.kind, x.offset, x.byteLength]),
    [
      ["array-begin", 0, 0],
      ["value", 0, 1],
      ["value", 1, 1],
      ["array-end", 2, 0],
    ],
  );
  assert.throws(
    () => parse(file(...d, desc(4, "<GRP>3,2,1"), chunk(4, [5]))),
    error("format"),
  );
});
test("borrowed Buffer input and yielded raw ownership remain separate; descriptors cannot be mutated", () => {
  const input = Buffer.from(
      file(desc(1, "<PTH>A\n<FRM>uint8"), chunk(1, [7]), chunk(1, [8])),
    ),
    before = Buffer.from(input),
    it = readMovesenseLog(input);
  const d = it.next().value;
  assert.throws(() => {
    d.data.path = "changed";
  }, TypeError);
  d.raw.payload.fill(255);
  const a = it.next().value;
  a.raw.payload.fill(0);
  a.raw.header.fill(0);
  assert.deepEqual(input, before);
  assert.equal(it.next().value.data.fields[0].value, 8);
  assert.equal(it.next().done, true);
});
test("iteration is demand-driven, abortable between records and early return does not validate an unread tail", () => {
  const ac = new AbortController(),
    it = readMovesenseLog(file(chunk(1, [1]), chunk(2, [2])), {
      signal: ac.signal,
    });
  assert.equal(it.next().value.data.id, 1);
  ac.abort();
  assert.throws(() => it.next(), error("aborted"));
  const early = readMovesenseLog(file(chunk(1, [1]), [255]));
  assert.equal(early.next().value.data.id, 1);
  assert.equal(early.return().done, true);
});
test("Heatshrink bounds, incomplete tokens, padding, supplied length and SBEM header are checked", () => {
  const f = fixture.compression[1],
    input = Buffer.from(f.inputHex, "hex"),
    output = Buffer.from(f.outputHex, "hex"),
    opts = {
      windowBits: f.windowBits,
      lookaheadBits: f.lookaheadBits,
      maxOutputBytes: output.length,
    };
  assert.throws(
    () => decodeMovesenseHeatshrink(input, { ...opts, maxOutputBytes: 8 }),
    error("capacity"),
  );
  assert.throws(
    () =>
      decodeMovesenseHeatshrink(input, {
        ...opts,
        maxOutputBytes: output.length + 1,
        expectedOutputBytes: output.length + 1,
      }),
    error("integrity"),
  );
  assert.throws(
    () => decodeMovesenseHeatshrink(Uint8Array.of(0xff), opts),
    error("format"),
  );
  assert.throws(
    () => decodeMovesenseHeatshrink(Uint8Array.of(0), opts),
    error("format"),
  );
  for (const options of [
    { windowBits: 3 },
    { lookaheadBits: 8 },
    { maxOutputBytes: NaN },
  ])
    assert.throws(
      () => decodeMovesenseHeatshrink(input, { ...opts, ...options }),
      error("input"),
    );
  const signal = AbortSignal.abort();
  assert.throws(
    () => decodeMovesenseHeatshrink(input, { ...opts, signal }),
    error("aborted"),
  );
});
test("native log and independent Heatshrink decoding run in an actual worker without loading native backends", async () => {
  const entry = new URL("../dist/local/movesense.js", import.meta.url).href;
  const worker = new Worker(
    `const {parentPort}=require('node:worker_threads');(async()=>{const api=await import(${JSON.stringify(entry)});parentPort.on('message',f=>{const b=api.decodeMovesenseHeatshrink(f.bytes,f.options);const records=[...api.readMovesenseLog(f.log)].filter(e=>e.kind==='data');parentPort.postMessage({header:new TextDecoder().decode(b.subarray(0,8)),records:records.length,clock:records[0].data.fields[1].value,nullAmplitude:records[1].data.fields.at(-1).value});});})();`,
    { eval: true },
  );
  try {
    const f = fixture.compression[0],
      result = new Promise((resolve, reject) => {
        worker.once("message", resolve);
        worker.once("error", reject);
      });
    const bytes = Uint8Array.from(Buffer.from(f.inputHex, "hex")),
      log = Uint8Array.from(Buffer.from(fixture.files[0].inputHex, "hex"));
    worker.postMessage(
      {
        bytes,
        log,
        options: {
          windowBits: f.windowBits,
          lookaheadBits: f.lookaheadBits,
          maxOutputBytes: Buffer.from(f.outputHex, "hex").length,
        },
      },
      [bytes.buffer, log.buffer],
    );
    assert.deepEqual(await result, {
      header: "SBEM0112",
      records: 3,
      clock: 1790943268573000n,
      nullAmplitude: null,
    });
  } finally {
    await worker.terminate();
  }
});
