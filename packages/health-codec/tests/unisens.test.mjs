import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  openUnisens,
  createUnisens,
  unisensFiles,
  readUnisensHeader,
  unisensDevice,
  UnisensError,
} from "../dist/files/unisens.js";
import { createHealthApi } from "../dist/api/index.js";
const ref = JSON.parse(
    readFileSync(
      new URL("./fixtures/unisens-reference.json", import.meta.url),
      "utf8",
    ),
  ),
  bytes = new TextEncoder();
const source = {
  targetUserId: "owner",
  connectionId: "recording",
  deviceId: "dataset",
  transport: "file",
};
const files = () =>
  Object.fromEntries(
    Object.entries(ref.files).map(([k, v]) => [k, Uint8Array.from(v)]),
  );
const input = (header = ref.header, data = files()) =>
  unisensFiles(bytes.encode(header), data);
const code = (expected) => (e) => {
  assert.equal(e.code, expected);
  if (e instanceof UnisensError)
    assert.equal(e.message, `Unisens: ${expected}`);
  return true;
};
const all = async (iterator) => {
  const result = [];
  for await (const row of iterator) result.push(row);
  return result;
};
const expectedValue = (value, type) =>
  type.includes("64") && !["double"].includes(type)
    ? BigInt(value)
    : value === "nan"
      ? NaN
      : value === "inf"
        ? Infinity
        : value === "-inf"
          ? -Infinity
          : Number(value);
test("manifest retains exact original bytes,all entry metadata,groups,extensions and naive start time", async () => {
  const h = await readUnisensHeader(bytes.encode(ref.header));
  assert.equal(h.entries.length, 49);
  assert.equal(h.timestampStart, "2024-11-03T01:30:00.123456789");
  assert.equal(h.groups[0].refs[0], "signal_int16_LITTLE.bin");
  assert.equal(h.customAttributes[0].key, "timeZoneId");
  assert.equal(
    h.node.attributes.find((a) => a.namespaceURI === "urn:test").value,
    "retained",
  );
  assert.deepEqual(h.raw, bytes.encode(ref.header));
});
test("all ten binary data types,both endian orders and signal/value rows match independent Python vectors", async () => {
  const r = await openUnisens(input(), { rowsPerBlock: 2 });
  try {
    for (const [id, e] of Object.entries(ref.expected)) {
      const blocks = await all(r.blocks(id));
      assert.equal(blocks.length, 2, id);
      assert.deepEqual(
        blocks.map((b) => b.done),
        [false, true],
        id,
      );
      for (let c = 0; c < 2; c++) {
        const actual = blocks.flatMap((b) => Array.from(b.channels[c].digital));
        const expected = e.values[c].map((v) => expectedValue(v, e.type));
        assert.deepEqual(actual, expected, id);
        assert.equal(blocks[0].dataType, e.type);
      }
      assert.deepEqual(
        Uint8Array.of(...blocks.flatMap((b) => [...b.raw])),
        Uint8Array.from(ref.files[id]),
      );
      if (e.kind === "values")
        assert.deepEqual(
          blocks.flatMap((b) => Array.from(b.sampleStamps)),
          e.stamps.map(BigInt),
        );
    }
  } finally {
    await r.close();
  }
});
test("physical projection is explicit,calibrated separately and retains native digital/raw values", async () => {
  const r = await openUnisens(input(), { physical: true });
  try {
    const b = (await all(r.blocks("signal_int16_LITTLE.bin")))[0];
    assert(b.channels[0].digital instanceof Int16Array);
    assert.equal(b.channels[0].physical[0], -16384);
    assert.equal(b.channels[0].digital[0], -32768);
    assert.deepEqual(
      b.raw,
      Uint8Array.from(
        ref.files.signal_int16_LITTLE?.bin ??
          ref.files["signal_int16_LITTLE.bin"],
      ),
    );
  } finally {
    await r.close();
  }
});
test("unsafe64-bit physical narrowing fails while exact integer reading remains available", async () => {
  const r = await openUnisens(input(), { physical: true });
  await assert.rejects(
    all(r.blocks("signal_uint64_BIG.bin")),
    code("unsupported"),
  );
  assert(!r.closed);
  await r.close();
});
test("missing calibration is never silently replaced by a physical scale", async () => {
  const h = ref.header.replace('baseline="0" lsbValue="0.5"', "");
  const r = await openUnisens(input(h), { physical: true });
  await assert.rejects(
    all(r.blocks("signal_int8_LITTLE.bin")),
    code("unsupported"),
  );
  await r.close();
});
test("CSV decimal commas,quoted comments and signed64 stamps retain their native evidence", async () => {
  const r = await openUnisens(input(), { rowsPerBlock: 1 });
  try {
    const s = await all(r.blocks("signal.csv"));
    assert.equal(s[0].channels[0].digital[0], 1.25);
    assert.equal(s[1].channels[1].digital[0], 4.5);
    assert.equal(s[0].raw[0].cells[0], "1,25");
    const v = await all(r.blocks("values.csv"));
    assert.equal(v[0].sampleStamps[0], 9007199254740993n);
    assert.equal(v[0].channels[0].digital[0], 9223372036854775807n);
    const e = await all(r.blocks("events.csv"));
    assert.equal(e[0].events[0].comment, "quoted; comment");
    assert.equal(e[0].events[0].sampleStamp, 9007199254740993n);
  } finally {
    await r.close();
  }
});
test("XML schema namespaces and reference-writer unqualified rows preserve IEEE fields,raw XML and fractional sample stamps", async () => {
  const r = await openUnisens(input());
  try {
    const s = (await all(r.blocks("signal.xml")))[0];
    assert.equal(s.channels[0].digital[0], Infinity);
    assert(Number.isNaN(s.channels[0].digital[1]));
    assert(Object.is(s.channels[1].digital[0], -0));
    assert(s.raw[0].rawXml.includes("<data>INF</data>"));
    const v = (await all(r.blocks("values.xml")))[0];
    assert.deepEqual(v.sampleStamps, [1.25, 9007199254740993n]);
    const e = (await all(r.blocks("events.xml")))[0];
    assert.equal(e.events[0].type, "α");
    assert.equal(e.events[0].comment, "x&y");
    assert.equal(e.events[0].sampleStampText, "1.25");
  } finally {
    await r.close();
  }
});
test("binary events retain both native strings as bytes without guessing a platform encoding", async () => {
  const r = await openUnisens(input());
  try {
    for (const id of ["events_LITTLE.bin", "events_BIG.bin"]) {
      const b = (await all(r.blocks(id)))[0];
      assert.equal(b.events[1].sampleStamp, 9007199254740993n);
      assert.equal(b.events[0].type, undefined);
      assert.deepEqual(b.events[0].typeBytes, Uint8Array.of(82, 0, 0, 0));
      assert.equal(b.events[0].commentBytes[0], 128);
    }
  } finally {
    await r.close();
  }
});
test("explicit Latin1 decoding maps bytes directly;invalid UTF8 is visible", async () => {
  const r = await openUnisens(input(), { eventTextEncoding: "latin1" });
  const b = (await all(r.blocks("events_LITTLE.bin")))[0];
  assert.equal(b.events[0].type, "R");
  assert.equal(b.events[0].comment.charCodeAt(0), 128);
  await r.close();
  const strict = await openUnisens(input(), { eventTextEncoding: "utf-8" });
  await assert.rejects(all(strict.blocks("events_LITTLE.bin")), code("format"));
  await strict.close();
});
test("raw access retains outer CSV quoting,XML prologues and opaque custom data exactly", async () => {
  const r = await openUnisens(input());
  try {
    for (const id of ["events.csv", "events.xml", "extra.log"])
      assert.deepEqual(
        await r.readRaw(id, 0, ref.files[id].length),
        Uint8Array.from(ref.files[id]),
      );
    await assert.rejects(all(r.blocks("extra.log")), code("unsupported"));
    assert(!r.closed);
  } finally {
    await r.close();
  }
});
test("binary and text ranges end finitely without a separate EOF pull", async () => {
  const r = await openUnisens(input(), { rowsPerBlock: 1 });
  try {
    for (const id of ["signal_int16_LITTLE.bin", "values.csv", "events.xml"]) {
      const b = await all(r.blocks(id, { fromRow: 1, toRow: 2 }));
      assert.equal(b.length, 1);
      assert.equal(b[0].firstRow, 1);
      assert.equal(b[0].done, true);
      const empty = await all(r.blocks(id, { fromRow: 1, toRow: 1 }));
      assert.equal(empty[0].rowCount, 0);
      assert.equal(empty[0].done, true);
    }
  } finally {
    await r.close();
  }
});
test("zero-byte signal and event files produce one checked terminal block", async () => {
  const f = files();
  f["signal_int16_LITTLE.bin"] = new Uint8Array();
  f["events.csv"] = new Uint8Array();
  const r = await openUnisens(input(ref.header, f));
  try {
    for (const id of ["signal_int16_LITTLE.bin", "events.csv"]) {
      const b = await all(r.blocks(id));
      assert.equal(b.length, 1);
      assert.equal(b[0].rowCount, 0);
      assert.equal(b[0].done, true);
    }
  } finally {
    await r.close();
  }
});
test("metadata snapshots and frozen block descriptors cannot alter subsequent decoding", async () => {
  const r = await openUnisens(input(), { rowsPerBlock: 1 });
  const m = r.metadata();
  m.raw.fill(0);
  m.entries[0].channels[0] = "changed";
  const iterator = r.blocks("signal_int16_LITTLE.bin"),
    b = (await iterator.next()).value;
  assert.throws(() => {
    b.entry.baseline = 999;
  });
  assert.equal(r.metadata().entries[0].channels[0], "a");
  assert.notEqual(r.metadata().raw[0], 0);
  await iterator.return();
  await r.close();
});
test("different entry clocks have independent cursors and a second consumer of one entry is rejected", async () => {
  const r = await openUnisens(input(), { rowsPerBlock: 1 }),
    a = r.blocks("signal_int16_LITTLE.bin"),
    b = r.blocks("values.csv");
  assert.equal((await a.next()).value.firstRow, 0);
  assert.equal((await b.next()).value.firstRow, 0);
  const duplicate = r.blocks("values.csv");
  await assert.rejects(duplicate.next(), code("busy"));
  assert.equal((await a.next()).value.firstRow, 1);
  await a.return();
  await b.return();
  await r.close();
});
test("malformed binary row tails,CSV widths and foreign XML namespaces fail explicitly", async () => {
  for (const [id, raw] of [
    ["signal_int16_LITTLE.bin", Uint8Array.of(1)],
    ["values.csv", bytes.encode("1;2\n")],
    ["events.xml", bytes.encode('<events xmlns="urn:foreign"/>')],
  ]) {
    const f = files();
    f[id] = raw;
    const r = await openUnisens(input(ref.header, f));
    await assert.rejects(all(r.blocks(id)), (e) =>
      ["format", "unsupported"].includes(e.code),
    );
    assert(r.closed);
    await r.close();
  }
});
test("duplicate/path/URI IDs,unresolved groups,unknown versions and entities cannot become file access", async () => {
  for (const h of [
    ref.header.replace("signal_int8_LITTLE.bin", "../escape.bin"),
    ref.header.replace("signal_int8_LITTLE.bin", "https://invalid/x"),
    ref.header.replace("signal_int8_LITTLE.bin", "signal_uint8_LITTLE.bin"),
    ref.header.replace('version="2.0"', 'version="1.0"'),
    ref.header.replace('ref="signal_int16_LITTLE.bin"', 'ref="missing.bin"'),
    '<!DOCTYPE unisens SYSTEM "https://invalid/x">' + ref.header,
  ]) {
    let opened = 0;
    const s = {
      header: bytes.encode(h),
      openEntry() {
        opened++;
        throw Error("never");
      },
    };
    await assert.rejects(openUnisens(s));
    assert.equal(opened, 0);
  }
});
test("bounded reads stay demand-driven without loading any unselected file", async () => {
  const reads = [];
  let opens = 0;
  const data = Uint8Array.from(ref.files["signal_int16_LITTLE.bin"]);
  const s = {
    header: bytes.encode(ref.header),
    openEntry(id) {
      opens++;
      assert.equal(id, "signal_int16_LITTLE.bin");
      return {
        size: data.length,
        async read(offset, length) {
          reads.push({ offset, length });
          return data.slice(offset, offset + length);
        },
      };
    },
  };
  const r = await openUnisens(s, { rowsPerBlock: 1 });
  assert.equal(opens, 0);
  const it = r.blocks("signal_int16_LITTLE.bin");
  await it.next();
  assert.deepEqual(reads, [{ offset: 0, length: 4 }]);
  await it.return();
  await r.close();
});
test("setup cancellation closes a late-open owned source once without reading its header", async () => {
  let resolve,
    closes = 0,
    reads = 0;
  const r = createUnisens(() => new Promise((r) => (resolve = r)), {
    timeoutMs: 15,
    closeTimeoutMs: 5,
  });
  await assert.rejects(r.ready, code("deadline"));
  assert.equal((await r.close()).forced, true);
  resolve({
    header: {
      size: 10,
      async read() {
        reads++;
        return new Uint8Array(10);
      },
    },
    openEntry() {},
    close() {
      closes++;
    },
  });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(closes, 1);
  assert.equal(reads, 0);
});
test("source ownership is exclusive and a closed-false host remains quarantined", async () => {
  const s = input(),
    r = await openUnisens(s);
  await assert.rejects(openUnisens(s), code("ownership"));
  assert(!s.closed);
  await r.close();
  const hostile = {
    header: bytes.encode(ref.header),
    openEntry: (id) => Uint8Array.from(ref.files[id]),
    closed: false,
    close() {},
  };
  const q = await openUnisens(hostile);
  assert.equal((await q.close()).forced, true);
  await assert.rejects(openUnisens(hostile), code("ownership"));
});
test("read concurrency is bounded and a stalled file read is fenced through cancellation", async () => {
  let resolve,
    closes = 0;
  const s = {
    header: bytes.encode(ref.header),
    openEntry() {
      return {
        size: 12,
        read() {
          return new Promise((r) => (resolve = r));
        },
      };
    },
    close() {
      closes++;
    },
  };
  const r = await openUnisens(s, {
    maxConcurrentReads: 1,
    timeoutMs: 20,
    closeTimeoutMs: 5,
  });
  const p = r.readRaw("signal_int16_LITTLE.bin", 0, 4);
  await assert.rejects(
    r.readRaw("signal_int16_LITTLE.bin", 0, 4),
    code("busy"),
  );
  await assert.rejects(p, code("deadline"));
  assert.equal((await r.close()).forced, true);
  resolve(new Uint8Array(4));
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(closes, 1);
});
test("common getters retain exact pinned arrays,separate entry streams and canonical sample-clock events", async () => {
  const b = createHealthApi({
    board: unisensDevice(
      {
        ecg: { id: "signal_int16_LITTLE.bin", dataType: "int16" },
        heartRate: { id: "values.csv", dataType: "int64" },
        events: { id: "events.xml" },
      },
      { source, open: () => input(), parser: { rowsPerBlock: 1 } },
    ),
  }).device("board");
  await b.start({ path: "forged" });
  const e = await b.getEcg();
  assert(e.data.ecg.channels[0].digital instanceof Int16Array);
  const hr = await b.getHeartRate();
  assert.equal(hr.data.heartRate.channels[0].digital[0], 9223372036854775807n);
  const event = await b.getEvents();
  assert.equal(event.data.events.data.events[0].clock.kind, "device");
  assert.equal(event.data.events.data.events[0].clock.value, "1.25");
  const second = await b.getEvents();
  assert.equal(
    second.data.events.data.events[0].clock.index,
    9007199254740993n,
  );
  await b.disconnect();
});
test("calendar fields are validated without changing DST-ambiguous or explicitly offset starts", async () => {
  for (const bad of [
    "2023-02-29T12:00:00",
    "2024-13-01T00:00:00",
    "2024-01-01T25:00:00",
    "2024-01-01T00:00:00+14:30",
  ])
    await assert.rejects(
      readUnisensHeader(
        bytes.encode(ref.header.replace("2024-11-03T01:30:00.123456789", bad)),
      ),
      code("format"),
    );
  const offset = "2024-11-03T01:30:00-07:00",
    h = await readUnisensHeader(
      bytes.encode(
        ref.header
          .replace("2024-11-03T01:30:00.123456789", offset)
          .replace('sampleRate="128.5"', 'sampleRate=" 128.5 "'),
      ),
    );
  assert.equal(h.timestampStart, offset);
  assert.equal(h.entries[0].sampleRate, 128.5);
});
test("reference defaults for binary event string widths remain distinguishable from original attributes", async () => {
  const h = ref.header.replace('typeLength="4" commentLength="8"', ""),
    f = files(),
    raw = new Uint8Array(19);
  new DataView(raw.buffer).setBigInt64(0, 7n, true);
  raw[8] = 82;
  f["events_LITTLE.bin"] = raw;
  const r = await openUnisens(input(h, f));
  const e = (await all(r.blocks("events_LITTLE.bin")))[0];
  assert.equal(e.events[0].typeBytes.length, 1);
  assert.equal(e.events[0].commentBytes.length, 10);
  assert.equal(
    e.entry.node.attributes.some((a) => a.name === "typeLength"),
    false,
  );
  await r.close();
});
test("one iterator rejects overlapping next calls without allocating a hidden read queue", async () => {
  let release;
  const r = await openUnisens(
    {
      header: bytes.encode(ref.header),
      openEntry() {
        return {
          size: 4,
          async read() {
            return new Promise((resolve) => (release = resolve));
          },
        };
      },
    },
    { timeoutMs: 1000 },
  );
  const it = r.blocks("signal_int16_LITTLE.bin"),
    first = it.next();
  await assert.rejects(it.next(), code("busy"));
  await new Promise((r) => setTimeout(r, 0));
  release(new Uint8Array(4));
  assert.equal((await first).value.done, true);
  await it.return();
  await r.close();
});
test("header and entry size limits reject before reading oversized data", async () => {
  let reads = 0;
  await assert.rejects(
    openUnisens(
      {
        header: {
          size: 1025,
          async read() {
            reads++;
            return new Uint8Array();
          },
        },
        openEntry() {},
      },
      { maxHeaderBytes: 1024 },
    ),
    code("capacity"),
  );
  assert.equal(reads, 0);
  const r = await openUnisens(
    {
      header: bytes.encode(ref.header),
      openEntry() {
        return {
          size: 2 ** 32,
          async read() {
            reads++;
            return new Uint8Array();
          },
        };
      },
    },
    { maxFileBytes: 100 },
  );
  await assert.rejects(all(r.blocks("signal_int16_LITTLE.bin")), code("input"));
  assert.equal(reads, 0);
  await r.close();
});
test("common cursors keep returning explicit empty terminal blocks after EOF without polling", async () => {
  const b = createHealthApi({
    b: unisensDevice(
      { events: { id: "events.xml" } },
      { source, open: () => input(), parser: { rowsPerBlock: 1 } },
    ),
  }).device("b");
  await b.start({});
  for await (const _ of b.stream("events")) {
  }
  const end = await b.getEvents();
  assert.equal(end.status, "ok");
  assert.equal(end.data.events.done, true);
  assert.equal(end.raw.block.rowCount, 0);
  assert.equal(end.data.events.data.events.length, 0);
  await b.disconnect();
});
test("wrong type/channel pins reject before common readiness", async () => {
  for (const selection of [
    { id: "signal_int16_LITTLE.bin", dataType: "float" },
    { id: "signal_int16_LITTLE.bin", channels: [{ index: 0, name: "wrong" }] },
  ]) {
    const b = createHealthApi({
      b: unisensDevice({ ecg: selection }, { source, open: () => input() }),
    }).device("b");
    await assert.rejects(b.start({}), (e) => e.code === "source-error");
    await b.disconnect();
  }
});
