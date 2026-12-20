import test from "node:test";
import assert from "node:assert/strict";
import {
  encodeWfdbAnnotations,
  encodeWfdbAhaAnnotations,
  copyWfdbAnnotations,
  readWfdbAnnotations,
  readWfdbAhaAnnotations,
  WfdbError,
} from "../dist/files/wfdb.js";
import { cat, annWord, annSkip, aux, aha } from "./fixtures/wfdb.mjs";
const error = (code) => (e) => e instanceof WfdbError && e.code === code;
const collect = async (it) => {
  const a = [];
  for await (const x of it) a.push(x);
  return a;
};
const bytes = async (it) => cat(...(await collect(it)));
const parsed = async (it) =>
  (await collect(readWfdbAnnotations(await bytes(it)))).filter(
    (e) => e.kind === "annotation",
  );
test("structured compact output preserves exact long/signed clocks,zero/custom codes and input order", async () => {
  const times = [0n, 1n, 1023n, 5000n, 4294967295n, -2147483650n, 0n],
    codes = [0, 1, 58, 5, 0, 22, 1],
    input = times.map((sample, i) => ({ sample, code: codes[i] }));
  const out = await parsed(encodeWfdbAnnotations(input, { chunkBytes: 17 }));
  assert.deepEqual(
    out.map((e) => e.sample),
    times,
  );
  assert.deepEqual(
    out.map((e) => e.code),
    codes,
  );
});
test("compact channel/num persist on wire while omitted inputs reset to0 and subtypes reset per event", async () => {
  const out = await parsed(
    encodeWfdbAnnotations([
      { sample: 0n, code: 1, channel: 255, num: -128, subtype: 127 },
      { sample: 1n, code: 5, channel: 255, num: -128 },
      { sample: 2n, code: 1 },
    ]),
  );
  assert.deepEqual(
    out.map((e) => [e.channel, e.num, e.subtype]),
    [
      [255, -128, 127],
      [255, -128, 0],
      [0, 0, 0],
    ],
  );
});
test("all AUX fields,zero-length bytes,high bytes and explicit odd padding survive semantic writing", async () => {
  const auxiliary = [
    { bytes: Uint8Array.of(0, 128, 255), padding: 77 },
    { bytes: new Uint8Array() },
    { bytes: Uint8Array.of(3, 4) },
  ];
  const [a] = await parsed(
    encodeWfdbAnnotations([{ sample: 0n, code: 22, auxiliary }]),
  );
  assert.equal(a.auxiliary.length, 3);
  for (let i = 0; i < 3; i++)
    assert.deepEqual(a.auxiliary[i].bytes, auxiliary[i].bytes);
  assert.equal(a.auxiliary[0].padding, 77);
});
test("byte-exact compact copying retains noncanonical modifier order,unused bits,notes and EOF padding", async () => {
  const b = cat(
    annSkip(-1),
    annWord(0, 1),
    annWord(22),
    aux("note"),
    Uint8Array.of(1, 247),
    annWord(62, 7),
    annWord(60, 255),
    aux("odd", 99),
    annWord(0),
    new Uint8Array(12345),
  );
  const out = await bytes(
    copyWfdbAnnotations(b, { format: "wfdb", chunkBytes: 31 }),
  );
  assert.deepEqual(out, b);
});
test("byte-exact copying supports Blob/range sources and both AHA source clocks", async () => {
  const b = cat(
    aha({ time: -123, unused: 42 }),
    new Uint8Array(1024).fill(255),
  );
  for (const format of ["aha-distribution", "aha-wfdb"]) {
    let reads = 0;
    const source = {
      size: b.length,
      async read(at, n) {
        reads++;
        return b.slice(at, at + n);
      },
    };
    assert.deepEqual(
      await bytes(copyWfdbAnnotations(source, { format, chunkBytes: 16 })),
      b,
    );
    assert.ok(reads <= 2);
    assert.deepEqual(
      await bytes(copyWfdbAnnotations(new Blob([b]), { format })),
      b,
    );
  }
});
test("output chunks are owned,bounded and source iteration stops under backpressure or early return", async () => {
  let consumed = 0,
    returned = 0;
  function* source() {
    try {
      for (let i = 0; i < 100; i++) {
        consumed++;
        yield { sample: BigInt(i), code: 1 };
      }
    } finally {
      returned++;
    }
  }
  const it = encodeWfdbAnnotations(source(), { chunkBytes: 16 });
  assert.equal(consumed, 0);
  const a = await it.next();
  assert.equal(a.value.length, 16);
  assert.equal(consumed, 8);
  a.value.fill(255);
  const b = await it.next();
  assert.equal(b.value[0], 1);
  assert.equal(consumed, 16);
  await it.return();
  assert.equal(returned, 1);
});
test("AHA structured native fields and signed PDP boundaries round-trip without subtype or code inference", async () => {
  const input = [
    {
      format: "aha-wfdb",
      timeUnit: "sample-intervals",
      time: -2147483648n,
      code: 85,
      subtype: 0,
      nativeWfdbCode: 42,
      auxiliary: Uint8Array.of(1, 0, 255),
      serial: 0,
      unused: 17,
    },
    {
      format: "aha-wfdb",
      timeUnit: "sample-intervals",
      time: 2147483647n,
      code: 255,
      nativeWfdbCode: 0,
    },
  ];
  const b = await bytes(
    encodeWfdbAhaAnnotations(input, { format: "aha-wfdb", chunkBytes: 17 }),
  );
  assert.equal(b.length, 1024);
  const a = await collect(readWfdbAhaAnnotations(b, { format: "aha-wfdb" }));
  assert.deepEqual(
    a.slice(0, 2).map((e) => e.time),
    [-2147483648n, 2147483647n],
  );
  assert.equal(a[0].subtype, 0);
  assert.equal(a[0].nativeWfdbCode, 42);
  assert.equal(a[0].unused, 17);
  assert.equal(a[0].serial, 0);
  assert.equal(a[1].serial, 2);
  assert.deepEqual([...a[0].auxiliary], [1, 0, 255, 0, 0, 0]);
});
test("AHA distribution reserved bytes remain uninterpreted and millisecond clock stays native", async () => {
  const reserved = Uint8Array.of(255, 254, 253, 252, 251, 250, 249, 248),
    b = await bytes(
      encodeWfdbAhaAnnotations(
        [
          {
            format: "aha-distribution",
            timeUnit: "milliseconds",
            time: 123n,
            code: 78,
            reserved,
          },
        ],
        { format: "aha-distribution" },
      ),
    );
  const [a] = await collect(
    readWfdbAhaAnnotations(b, { format: "aha-distribution" }),
  );
  assert.equal(a.time, 123n);
  assert.deepEqual(a.reserved, reserved);
  assert.equal("nativeWfdbCode" in a, false);
});
test("canonical AHA EOF includes a full1024-byte block for empty and aligned streams", async () => {
  for (const n of [0, 64]) {
    const input = Array.from({ length: n }, (_, i) => ({
      format: "aha-distribution",
      timeUnit: "milliseconds",
      time: BigInt(i),
      code: 78,
    }));
    const b = await bytes(
      encodeWfdbAhaAnnotations(input, { format: "aha-distribution" }),
    );
    assert.equal(b.length, n * 16 + 1024);
    assert.ok(b.slice(n * 16).every((x) => x === 255));
  }
});
test("compact skip amplification,record/count/file limits fail before unbounded allocation", async () => {
  for (const [input, options] of [
    [[{ sample: 1n << 100n, code: 1 }], {}],
    [[{ sample: 0n, code: 1 }], { maxAnnotationBytes: 1 }],
    [
      [
        { sample: 0n, code: 1 },
        { sample: 1n, code: 1 },
      ],
      { maxAnnotations: 1 },
    ],
    [[{ sample: 0n, code: 1 }], { maxFileBytes: 3 }],
  ])
    await assert.rejects(
      bytes(encodeWfdbAnnotations(input, options)),
      error("bounds"),
    );
});
test("structured compact fields reject pseudo codes,out-of-range numbers and oversized or shared AUX", async () => {
  for (const fields of [
    { code: 59 },
    { channel: 256 },
    { num: -129 },
    { subtype: 128 },
    { auxiliary: [{ bytes: new Uint8Array(256) }] },
  ])
    await assert.rejects(
      bytes(encodeWfdbAnnotations([{ sample: 0n, code: 1, ...fields }])),
      error("bounds"),
    );
  for (const fields of [
    { sample: 1 },
    { channel: 0.5 },
    { auxiliary: [{ bytes: new Uint8Array(new SharedArrayBuffer(1)) }] },
    { auxiliary: [{ bytes: new Uint8Array(2), padding: 0 }] },
  ])
    await assert.rejects(
      bytes(encodeWfdbAnnotations([{ sample: 0n, code: 1, ...fields }])),
      error("input"),
    );
});
test("AHA refuses lossy truncation,clock mismatch and reserved EOF byte", async () => {
  const base = {
    format: "aha-wfdb",
    timeUnit: "sample-intervals",
    time: 0n,
    code: 78,
    nativeWfdbCode: 1,
  };
  for (const fields of [
    { auxiliary: new Uint8Array(7) },
    { time: 2147483648n },
    { unused: 255 },
    { nativeWfdbCode: 256 },
  ])
    await assert.rejects(
      bytes(
        encodeWfdbAhaAnnotations([{ ...base, ...fields }], {
          format: "aha-wfdb",
        }),
      ),
      error("bounds"),
    );
  await assert.rejects(
    bytes(
      encodeWfdbAhaAnnotations([{ ...base, timeUnit: "milliseconds" }], {
        format: "aha-wfdb",
      }),
    ),
    error("input"),
  );
  await assert.rejects(
    bytes(
      encodeWfdbAhaAnnotations(
        [
          {
            ...base,
            format: "aha-distribution",
            timeUnit: "milliseconds",
            reserved: new Uint8Array(7),
          },
        ],
        { format: "aha-distribution" },
      ),
    ),
    error("bounds"),
  );
});
test("truncated or dirty originals cannot produce a completed byte-exact export", async () => {
  for (const b of [annWord(1), cat(annWord(0), Uint8Array.of(1))])
    await assert.rejects(
      bytes(copyWfdbAnnotations(b, { format: "wfdb" })),
      (e) => ["truncated", "format"].includes(e.code),
    );
  await assert.rejects(
    bytes(copyWfdbAnnotations(aha(), { format: "aha-wfdb" })),
    error("truncated"),
  );
});
test("source errors,invalid options and cancellation use fixed diagnostics", async () => {
  async function* broken() {
    throw Error("private-source-detail");
  }
  await assert.rejects(bytes(encodeWfdbAnnotations(broken())), error("io"));
  await assert.rejects(bytes(encodeWfdbAnnotations(null)), error("input"));
  await assert.rejects(
    bytes(encodeWfdbAnnotations([], { chunkBytes: 15 })),
    error("input"),
  );
  await assert.rejects(
    bytes(copyWfdbAnnotations(Uint8Array.of(0, 0), { format: "guess" })),
    error("input"),
  );
  const a = new AbortController();
  a.abort();
  await assert.rejects(
    bytes(encodeWfdbAnnotations([], { signal: a.signal })),
    error("aborted"),
  );
});
