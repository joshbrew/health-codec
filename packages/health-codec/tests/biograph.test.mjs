import test from "node:test";
import assert from "node:assert/strict";
import {
  openBioGraph,
  bioGraphDevice,
  connectBioGraph,
} from "../dist/files/biograph.js";
import { HealthImportError } from "../dist/files/binary.js";
import { createHealthApi } from "../dist/api/index.js";
import { fixture, source } from "./fixtures/biograph.mjs";
test("arbitrary precision stays authoritative in raw cells while numeric projections explicitly use Number", async () => {
  const text = "9007199254740993",
    file = await openBioGraph(fixture({ rows: [`0,${text}`] }).bytes, {
      mode: "channel",
    });
  const [row] = await rows(file);
  assert.equal(row.cells[1], text);
  assert.equal(row.value, 9007199254740992);
});
test("large range input remains demand-driven and disconnect stops further disk-range requests", async () => {
  const f = fixture({
    rows: Array.from({ length: 10000 }, (_, i) => `${i},${i + 1}`),
  });
  let bytesRead = 0,
    reads = 0,
    closes = 0;
  const sourceInput = {
    size: f.bytes.length,
    async read(at, n) {
      reads++;
      bytesRead += n;
      return f.bytes.slice(at, at + n);
    },
  };
  const b = board(f, {
    blockRows: 5,
    parser: { mode: "channel", chunkBytes: 64 },
    open: () => ({
      input: sourceInput,
      close: () => {
        closes++;
      },
    }),
  });
  await b.d.start({});
  const value = await b.d.getPpg();
  assert.equal(value.raw.rows.length, 5);
  assert.equal(value.raw.done, false);
  assert.ok(bytesRead < 1024);
  const before = reads;
  await b.d.disconnect();
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(reads, before);
  assert.equal(closes, 1);
  assert.equal(b.d.api.lastCloseResult.forced, false);
});
test("source I/O errors are redacted and an early iterator return performs no further reads", async () => {
  await assert.rejects(
    openBioGraph(
      {
        size: 100,
        read: async () => {
          throw Error("private-file-path");
        },
      },
      { mode: "channel" },
    ),
    (e) => code("format")(e) && !e.message.includes("private"),
  );
  const f = fixture();
  let reads = 0;
  const file = await openBioGraph(
    {
      size: f.bytes.length,
      read: async (at, n) => {
        reads++;
        return f.bytes.slice(at, at + n);
      },
    },
    { mode: "channel", chunkBytes: 1 },
  );
  const it = file.rows();
  await it.next();
  const before = reads;
  await it.return();
  assert.equal(reads, before);
});
test("short reads are rejected and concurrent owned operations cannot interleave the cursor", async () => {
  await assert.rejects(
    openBioGraph(
      { size: 100, read: async () => new Uint8Array(1) },
      { mode: "channel" },
    ),
    code("truncated"),
  );
  const f = fixture(),
    life = new AbortController();
  let release;
  const c = connectBioGraph(
    {},
    {
      source,
      metric: "eda",
      unit: null,
      blockRows: 1,
      parser: { mode: "channel", chunkBytes: 1 },
      open: () => ({
        input: {
          size: f.bytes.length,
          async read(at, n) {
            if (
              at >=
              new TextEncoder().encode(f.text.slice(0, f.text.indexOf("0.000")))
                .length
            )
              await new Promise((r) => (release = r));
            return f.bytes.slice(at, at + n);
          },
        },
      }),
    },
    life.signal,
  );
  await c.ready;
  const pending = c.read();
  await new Promise((r) => setTimeout(r, 5));
  await assert.rejects(c.read(), (e) => e.code === "busy");
  // Abort the blocked operation rather than fabricating a successful concurrent read.
  life.abort();
  await assert.rejects(pending);
  release();
  await c.close();
});
test("deadline distinguishes unconfirmed close and late source release;no duplicate close or late result", async () => {
  const f = fixture(),
    h = await openBioGraph(f.bytes, { mode: "channel" });
  let release,
    closes = 0;
  const c = connectBioGraph(
    {},
    {
      source,
      metric: "ecg",
      unit: null,
      parser: { mode: "channel", chunkBytes: 1 },
      timeoutMs: 30,
      closeTimeoutMs: 5,
      open: () => ({
        input: {
          size: f.bytes.length,
          async read(at, n) {
            if (at >= h.header.dataOffset)
              await new Promise((r) => (release = r));
            return f.bytes.slice(at, at + n);
          },
        },
        close: () => {
          closes++;
        },
      }),
    },
    new AbortController().signal,
  );
  await c.ready;
  await assert.rejects(c.read(), code("deadline"));
  assert.equal((await c.close()).forced, true);
  release();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(closes, 1);
});
const code = (value) => (e) =>
  e instanceof HealthImportError && e.code === value;
async function rows(file) {
  return Array.fromAsync(file.rows());
}
function board(f, extra = {}) {
  let closes = 0;
  const definition = bioGraphDevice({
    source,
    metric: "ppg",
    unit: null,
    parser: { mode: "channel" },
    blockRows: 2,
    open: () => ({
      input: f.bytes,
      close: () => {
        closes++;
        return { forced: false };
      },
    }),
    ...extra,
  });
  return {
    d: createHealthApi({ board: definition }).device("board"),
    closes: () => closes,
  };
}
test("source-layout channel vector preserves original headers,cells,numbers,bytes and unknown rate/unit", async () => {
  const f = fixture(),
    file = await openBioGraph(f.bytes, { mode: "channel" });
  f.bytes.fill(0);
  assert.deepEqual(file.header.lines, f.lines);
  assert.equal(file.header.sampleRateHz, null);
  const r = await rows(file);
  assert.deepEqual(
    r.map((x) => [x.timeSeconds, x.value]),
    [
      [0, 1.25],
      [0.004, -2.5],
      [0.008, 0],
    ],
  );
  assert.deepEqual(r[0].cells, ["0.000", " +1.2500e+0 "]);
  assert.equal(r[0].lineStart, 10);
  const expected = new TextEncoder().encode(f.text);
  assert.deepEqual(await file.readBytes(0, expected.length), expected);
  const h = file.headerBytes();
  h.fill(0);
  assert.notEqual(file.headerBytes()[0], 0);
  await assert.rejects(rows(file), code("input"));
});
test("one-byte ranges handle split BOM,multibyte Unicode,CRLF and numeric tokens without eager body loading", async () => {
  const f = fixture();
  let reads = 0,
    max = 0;
  const input = {
    size: f.bytes.length,
    async read(at, n) {
      reads++;
      max = Math.max(max, n);
      return f.bytes.slice(at, at + n);
    },
  };
  const file = await openBioGraph(input, {
    mode: "channel",
    chunkBytes: 1,
    expectedHeader: f.lines,
  });
  assert.ok(reads < f.bytes.length);
  const r = await rows(file);
  assert.equal(max, 1);
  assert.equal(r.length, 3);
  assert.equal(file.header.lines[2], "Participant: Zoë 東京");
});
test("interval mode retains duplicate times and the second value,without deriving peaks or interval units", async () => {
  const file = await openBioGraph(
    fixture({ mode: "interval", rows: ["0.25,800", "0.25,810", "1.1,850"] })
      .bytes,
    { mode: "interval" },
  );
  assert.deepEqual(
    (await rows(file)).map((r) => [r.timeSeconds, r.value]),
    [
      [0.25, 800],
      [0.25, 810],
      [1.1, 850],
    ],
  );
});
test("mode,exact header pins,ambiguous markers,unsupported bare CR and truncated header fail closed", async () => {
  const f = fixture();
  await assert.rejects(
    openBioGraph(f.bytes, { mode: "interval" }),
    code("format"),
  );
  await assert.rejects(
    openBioGraph(f.bytes, {
      mode: "channel",
      expectedHeader: f.lines.map((x, i) => (i === 3 ? "other" : x)),
    }),
    code("format"),
  );
  await assert.rejects(
    openBioGraph(
      fixture({
        header: f.lines.map((x, i) => (i === 1 ? "Interval Data Export" : x)),
      }).bytes,
      { mode: "channel" },
    ),
    code("format"),
  );
  await assert.rejects(
    openBioGraph(fixture({ ending: "\r" }).bytes, { mode: "channel" }),
    code("truncated"),
  );
  await assert.rejects(
    openBioGraph(new TextEncoder().encode("Export Channel Data\n"), {
      mode: "channel",
    }),
    code("truncated"),
  );
  await assert.rejects(
    openBioGraph(f.bytes, { mode: "channel", maxHeaderBytes: 12 }),
    code("capacity"),
  );
});
test("only two finite decimal columns are accepted;raw bad cell content never appears in diagnostics", async () => {
  for (const r of [
    "0,NaN",
    "0,Infinity",
    "0,",
    "0,1,2",
    "0,0x10",
    "0,secret-data",
    "0,1e999",
    "1,1\n0,2",
    '0,"broken',
  ]) {
    const file = await openBioGraph(fixture({ rows: [r] }).bytes, {
      mode: "channel",
    });
    await assert.rejects(
      rows(file),
      (e) =>
        code(r === "0,1,2" ? "capacity" : "format")(e) &&
        !e.message.includes("secret-data"),
    );
  }
});
test("explicit rate checks span rows/chunks;rounded timestamps require explicit tolerance", async () => {
  const f = fixture();
  const file = await openBioGraph(f.bytes, {
    mode: "channel",
    sampleRateHz: 250,
    toleranceSeconds: 1e-12,
    chunkBytes: 2,
  });
  assert.equal((await rows(file)).length, 3);
  const bad = await openBioGraph(f.bytes, {
    mode: "channel",
    sampleRateHz: 100,
    toleranceSeconds: 0,
  });
  await assert.rejects(rows(bad), code("format"));
  await assert.rejects(
    openBioGraph(f.bytes, { mode: "channel", toleranceSeconds: 0 }),
    code("input"),
  );
});
test("row,cell,range and file capacities are enforced before further output or memory snapshot", async () => {
  const f = fixture();
  await assert.rejects(
    openBioGraph(f.bytes, { mode: "channel", maxFileBytes: 1 }),
    code("capacity"),
  );
  const a = await openBioGraph(f.bytes, { mode: "channel", maxRows: 1 });
  await assert.rejects(rows(a), code("capacity"));
  const b = await openBioGraph(f.bytes, { mode: "channel", maxCellChars: 3 });
  await assert.rejects(rows(b), code("capacity"));
  await assert.rejects(b.readBytes(0, 32769), code("input"));
  await assert.rejects(b.readBytes(-1, 1), code("input"));
});
test("UTF-8 errors are rejected in header/body;aborting before open or while iterating stops reads", async () => {
  const f = fixture(),
    bad = f.bytes.slice();
  bad[12] = 255;
  await assert.rejects(openBioGraph(bad, { mode: "channel" }), code("format"));
  const body = f.bytes.slice();
  body[body.length - 1] = 255;
  const file = await openBioGraph(body, { mode: "channel" });
  await assert.rejects(rows(file), code("format"));
  const c = new AbortController();
  c.abort();
  await assert.rejects(
    openBioGraph(f.bytes, { mode: "channel", signal: c.signal }),
    code("aborted"),
  );
  const life = new AbortController(),
    a = await openBioGraph(f.bytes, {
      mode: "channel",
      signal: life.signal,
      chunkBytes: 2,
    }),
    it = a.rows();
  await it.next();
  life.abort();
  await assert.rejects(it.next(), code("aborted"));
});
test("typed common getter retains data/raw,finite shared cursor,canonical native API and clean replay", async () => {
  const f = fixture(),
    b = board(f);
  await b.d.start({});
  const a = await b.d.getPpg();
  assert.equal(a.status, "ok");
  assert.equal(a.data.ppg.metric, "ppg");
  assert.equal(a.data.ppg.unit, null);
  assert.equal(a.raw.rows[0].cells[1], " +1.2500e+0 ");
  const c = b.d.api.connection();
  assert.equal(c.metadata().layout, "biograph-nine-line-two-column");
  assert.deepEqual(await c.readBytes(0, 3), f.bytes.slice(0, 3));
  const last = await b.d.getPpg();
  assert.equal(last.raw.done, true);
  assert.equal(last.raw.rows.length, 1);
  await b.d.disconnect();
  assert.equal(b.closes(), 1);
  assert.equal(b.d.api.lastCloseResult.forced, false);
  await b.d.start({});
  assert.equal((await b.d.getPpg()).raw.rows[0].index, 0);
  await b.d.disconnect();
  assert.equal(b.closes(), 2);
});
test("exact block multiples emit a finite empty terminal reading and stream consumes each row once", async () => {
  const b = board(fixture({ rows: ["0,1", "1,2", "2,3", "3,4"] }));
  await b.d.start({});
  const r = [];
  for await (const x of b.d.stream("ppg")) {
    r.push(x.raw);
  }
  assert.deepEqual(
    r.map((x) => x.rows.length),
    [2, 2, 0],
  );
  assert.equal(r.at(-1).done, true);
  await b.d.disconnect();
});
test("configuration snapshots prevent post-construction mutation of exact header pins", async () => {
  const f = fixture(),
    pins = [...f.lines],
    parser = { mode: "channel", expectedHeader: pins };
  const b = board(f, { parser });
  pins[0] = "different";
  parser.mode = "interval";
  await b.d.start({});
  assert.equal((await b.d.getPpg()).raw.header.mode, "channel");
  await b.d.disconnect();
});
test("malformed setup and ignored late-open cancellation release the owned file exactly once", async () => {
  const f = fixture(),
    b = board(f, { parser: { mode: "interval" } });
  await assert.rejects(b.d.start({}));
  assert.equal(b.closes(), 1);
  let release,
    closes = 0;
  const life = new AbortController(),
    c = connectBioGraph(
      {},
      {
        source,
        metric: "eeg",
        unit: null,
        parser: { mode: "channel" },
        open: () => new Promise((r) => (release = r)),
      },
      life.signal,
    );
  life.abort();
  await assert.rejects(c.ready);
  release({
    input: f.bytes,
    close: () => {
      closes++;
    },
  });
  await new Promise((r) => setTimeout(r, 10));
  await c.close();
  assert.equal(closes, 1);
});
