import test from "node:test";
import assert from "node:assert/strict";
import {
  openWfdb,
  parseWfdbFlacInfo,
  readWfdbAhaAnnotations,
  WfdbError,
} from "../dist/files/wfdb.js";
import { text, cat, flacPrefix as prefix, aha } from "./fixtures/wfdb.mjs";
const error = (code) => (e) => e instanceof WfdbError && e.code === code;
function compressed({
  format = 516,
  spf = 2,
  offset = 2,
  bits = 16,
  samples = 8n,
  flac,
} = {}) {
  return {
    header: text(
      `synthetic 2 125 3\nsignal.dat ${format}x${spf}+${offset} 200(0)/mV 16 0 0 0 0 A\nsignal.dat ${format}x${spf}+${offset} 200(0)/mV 16 0 0 0 0 B\n`,
    ),
    files: { "signal.dat": prefix({ bits, samples }) },
    flac,
  };
}
const collect = async (it) => {
  const a = [];
  for await (const x of it) a.push(x);
  return a;
};
test("FLAC prefix preserves exact metadata,unknown length and independent clock", () => {
  const b = prefix(),
    i = parseWfdbFlacInfo(b);
  b.fill(0);
  assert.equal(i.sampleRateHz, 96000);
  assert.equal(i.channels, 2);
  assert.equal(i.bitsPerSample, 16);
  assert.equal(i.samples, 8n);
  assert.equal(i.raw[0], 102);
  assert.equal(parseWfdbFlacInfo(prefix({ samples: 0n })).samples, null);
});
test("FLAC rejects malformed STREAMINFO,SAB and truncated prefixes", () => {
  assert.throws(
    () => parseWfdbFlacInfo(new Uint8Array(41)),
    error("truncated"),
  );
  for (const index of [0, 4, 7, 8]) {
    const b = prefix();
    b[index] = 99;
    assert.throws(() => parseWfdbFlacInfo(b), error("format"));
  }
  assert.throws(
    () => parseWfdbFlacInfo(new Uint8Array(new SharedArrayBuffer(42))),
    error("input"),
  );
});
test("explicit FLAC seam preserves multirate order,+sample offset,WFDB rate,sentinels and codec ownership", async () => {
  let closed = 0,
    reads = [];
  const flac = {
    async open() {
      return {
        async close() {
          closed++;
        },
        async read(start, count) {
          reads.push([start, count]);
          return Int32Array.from(
            Array.from({ length: count }, (_, i) => [
              Number(start) + i,
              100 + Number(start) + i,
            ]).flat(),
          );
        },
      };
    },
  };
  const c = await openWfdb(compressed({ flac }));
  const p = (await c.readSignals({ startFrame: 1n, frameCount: 1 })).parts[0];
  assert.deepEqual([...p.channels[0].digital], [4, 5]);
  assert.deepEqual([...p.channels[1].digital], [104, 105]);
  assert.equal(p.channels[0].sampleRateHz, 250);
  assert.equal(p.compressed[0].info.sampleRateHz, 96000);
  assert.deepEqual(reads, [[4n, 2]]);
  assert.deepEqual(p.raw, []);
  assert.equal(p.compressed[0].startSample, 4n);
  await c.close();
  await c.close();
  assert.equal(closed, 1);
});
test("FLAC missing backend,channel/SPF/bit/length mismatch and output budget fail before decode", async () => {
  await assert.rejects(openWfdb(compressed()), error("unsupported"));
  for (const [arg, code] of [
    [{ bits: 24 }, "format"],
    [{ samples: 7n }, "truncated"],
  ])
    await assert.rejects(
      openWfdb(
        compressed({
          ...arg,
          flac: {
            open() {
              throw Error("must not open");
            },
          },
        }),
      ),
      error(code),
    );
  const x = compressed({
    flac: {
      open() {
        throw Error("must not open");
      },
    },
  });
  x.header = text(
    new TextDecoder()
      .decode(x.header)
      .replace(
        "516x2+2 200(0)/mV 16 0 0 0 0 B",
        "516x1+2 200(0)/mV 16 0 0 0 0 B",
      ),
  );
  await assert.rejects(openWfdb(x), error("format"));
  let reads = 0;
  const c = await openWfdb(
    compressed({
      flac: {
        async open() {
          return {
            async close() {},
            async read() {
              reads++;
              return new Int32Array(4);
            },
          };
        },
      },
    }),
    { maxReadBytes: 35 },
  );
  await assert.rejects(c.readSignals({ frameCount: 1 }), error("bounds"));
  assert.equal(reads, 0);
  await c.close();
});
test("FLAC rejects wrong output shape,shared arrays and out-of-resolution counts", async () => {
  for (const data of [
    new Int32Array(1),
    new Int32Array(new SharedArrayBuffer(16)),
    Int32Array.of(40000, 0, 0, 0),
  ]) {
    const c = await openWfdb(
      compressed({
        flac: {
          async open() {
            return {
              async close() {},
              async read() {
                return data;
              },
            };
          },
        },
      }),
    );
    await assert.rejects(c.readSignals({ frameCount: 1 }), (e) =>
      ["io", "format"].includes(e.code),
    );
    await c.close();
  }
});
test("FLAC delayed codec initialization after cancellation is closed exactly once", async () => {
  const a = new AbortController();
  let resolve,
    closed = 0;
  const p = openWfdb(
    compressed({
      flac: {
        open() {
          return new Promise((r) => (resolve = r));
        },
      },
    }),
    { signal: a.signal },
  );
  await new Promise((r) => setImmediate(r));
  a.abort();
  await assert.rejects(p, error("aborted"));
  resolve({
    async read() {
      return new Int32Array();
    },
    async close() {
      closed++;
    },
  });
  await new Promise((r) => setImmediate(r));
  assert.equal(closed, 1);
});
test("AHA distribution and WFDB timestamps remain distinct;reserved bytes and native code survive", async () => {
  const raw = cat(
    aha({ time: -123, serial: 65535, unused: 17 }),
    new Uint8Array(992).fill(255),
  );
  const distribution = await collect(
      readWfdbAhaAnnotations(raw, { format: "aha-distribution" }),
    ),
    native = await collect(readWfdbAhaAnnotations(raw, { format: "aha-wfdb" }));
  assert.equal(distribution[0].time, -123n);
  assert.equal(distribution[0].timeUnit, "milliseconds");
  assert.equal(distribution[0].reserved[0], 254);
  assert.equal(distribution[0].serial, 65535);
  assert.equal(distribution[0].unused, 17);
  assert.equal(native[0].timeUnit, "sample-intervals");
  assert.equal(native[0].subtype, -2);
  assert.equal(native[0].nativeWfdbCode, 42);
  assert.equal(native[0].mappedWfdbCode, 1);
  assert.deepEqual([...native[0].auxiliary], [1, 0, 3, 4, 5, 6]);
  assert.equal("channel" in native[0], false);
  assert.equal(native[1].trailingPaddingBytes, 991);
  assert.deepEqual(native[0].raw, raw.slice(0, 16));
});
test("AHA source mapping is explicit,unknown ASCII remains unmapped and unreadable subtype stays raw", async () => {
  const all = await collect(
    readWfdbAhaAnnotations(
      cat(
        aha({ code: "U", tail: [0, 14, 0, 0, 0, 0, 0, 0] }),
        aha({ code: "X" }),
        Uint8Array.of(255),
      ),
      { format: "aha-wfdb" },
    ),
  );
  assert.equal(all[0].mappedWfdbCode, 14);
  assert.equal(all[0].subtype, 0);
  assert.equal(all[1].mappedWfdbCode, null);
  assert.equal(all[1].code, 88);
});
for (const [name, raw, options, code] of [
  ["EOF missing", aha(), {}, "truncated"],
  ["partial record", new Uint8Array(15), {}, "truncated"],
  ["bad padding", cat(Uint8Array.of(255, 0)), {}, "format"],
  [
    "record limit",
    cat(aha(), aha(), Uint8Array.of(255)),
    { maxAnnotations: 1 },
    "bounds",
  ],
  [
    "record bytes",
    cat(aha(), Uint8Array.of(255)),
    { maxAnnotationBytes: 15 },
    "bounds",
  ],
])
  test("AHA " + name, async () => {
    await assert.rejects(
      collect(readWfdbAhaAnnotations(raw, { format: "aha-wfdb", ...options })),
      error(code),
    );
  });
test("AHA explicit mode,abort and fixed source errors", async () => {
  await assert.rejects(
    collect(readWfdbAhaAnnotations(aha(), { format: "auto" })),
    error("input"),
  );
  const a = new AbortController();
  a.abort();
  await assert.rejects(
    collect(
      readWfdbAhaAnnotations(aha(), { format: "aha-wfdb", signal: a.signal }),
    ),
    error("aborted"),
  );
  await assert.rejects(
    collect(
      readWfdbAhaAnnotations(
        {
          size: 16,
          read() {
            throw Error("secret");
          },
        },
        { format: "aha-wfdb" },
      ),
    ),
    error("io"),
  );
});
