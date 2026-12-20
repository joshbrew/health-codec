import test from "node:test";
import assert from "node:assert/strict";
import * as v from "../dist/local/viatom/bbsm-bs1.js";
import * as all from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import { gattFixture } from "./fixtures/viatom.mjs";
import { bs1Frame } from "./fixtures/viatom-bs1.mjs";
import {
  bs1Directory,
  bs1RecordPeer,
  bs1StoredBytes,
} from "./fixtures/viatom-bs1-records.mjs";
const parse = (command, payload, type = 1, max = 255) =>
    v.decodeViatomBs1Data(
      v.createViatomBs1Decoder().push(bs1Frame(command, payload, type))[0],
      max,
    ),
  tick = () => new Promise((r) => setTimeout(r, 0));

test("canonical stored exports and emptyF1 query preserve all256 counters", () => {
  assert.strictEqual(all.viatomBs1FileDevice, v.viatomBs1FileDevice);
  assert.strictEqual(
    all.decodeViatomBs1FileContent,
    v.decodeViatomBs1FileContent,
  );
  for (let n = 0; n < 256; n++)
    assert.deepEqual(
      v.encodeViatomBs1Query("file-list", n),
      bs1Frame(241, new Uint8Array(), 0, n),
    );
});
test("all256 unsigned directory counts retain every entry, signed SDK skip quirk, duplicates and suffix", () => {
  for (let n = 0; n < 256; n++) {
    const raw = bs1Directory(
        Array.from({ length: n }, () =>
          Uint8Array.of(32, 0, 65, 255, 128, 66, 0, 32),
        ),
      ),
      r = v.decodeViatomBs1FileList(raw);
    assert.equal(r.countRaw, n);
    assert.equal(r.sdkCountSigned, (n << 24) >> 24);
    assert.equal(r.sdkWouldSkipEntries, n >= 128);
    assert.equal(r.files.length, n);
    assert.equal(r.sdkFileNames.length, n < 128 ? n : 0);
    assert.deepEqual(r.extensions, Uint8Array.of(165));
    assert.deepEqual(r.raw, raw);
    assert.equal(r.clockBasis, "not-established");
    if (n) {
      assert.equal(r.files[0].sdkName, "A\uffff\uff80B");
      assert.equal(r.files[0].utf8.value, null);
      assert.equal(r.files[0].size, null);
      assert.deepEqual(r.files[0].raw, raw.slice(1, 17));
    }
  }
});
test("all256 byte-char name values retain raw bytes, source trim and strict/replacement UTF8 distinction", () => {
  for (let n = 0; n < 256; n++) {
    const name = new Uint8Array(16).fill(n),
      r = v.decodeViatomBs1FileList(bs1Directory([name]));
    assert.deepEqual(r.files[0].raw, name);
    assert.equal(
      r.files[0].sdkName,
      n <= 32 ? "" : String.fromCharCode(n < 128 ? n : n + 65280).repeat(16),
    );
    assert.equal(r.files[0].utf8.replacementBasis, "web-textdecoder");
    if (n >= 128) assert.equal(r.files[0].utf8.value, null);
  }
});
test("full declared directory required before allocation; source guard errors never yield padded names", () => {
  const b = bs1Directory(["A", "B"], new Uint8Array());
  for (let n = 0; n < b.length; n++) {
    const r = parse(241, b.slice(0, n));
    assert.equal(r.kind, "opaque");
    assert.equal(r.reason, n ? "incomplete-file-list" : "short-known-prefix");
    assert.throws(() => v.decodeViatomBs1FileList(b.slice(0, n)));
  }
  assert.throws(
    () => v.decodeViatomBs1FileList(b, 1),
    (e) => e.code === "capacity",
  );
  assert.throws(
    () => parse(241, b, 1, 1),
    (e) => e.code === "capacity",
  );
  for (const max of [0, 256, 1.5])
    assert.throws(() => v.decodeViatomBs1FileList(b, max));
});
test("all source header values: directory ungated, F2/F3/F4 require exactly1; all LE32 size bits and suffix retained", () => {
  for (let t = 0; t < 256; t++) {
    assert.equal(parse(241, bs1Directory(), t).kind, "file-list");
    for (const [c, p] of [
      [242, Uint8Array.of(255, 255, 255, 255, 9)],
      [243, Uint8Array.of(255)],
      [244, new Uint8Array()],
    ]) {
      const r = parse(c, p, t);
      assert.equal(
        r.kind,
        t === 1
          ? c === 242
            ? "file-start"
            : c === 243
              ? "file-data"
              : "file-end"
          : "response-error",
      );
      assert.deepEqual(r.raw, p);
    }
  }
  for (const n of [0, 1, 0x7fffffff, 0x80000000, 0xffffffff]) {
    const b = new Uint8Array(6);
    new DataView(b.buffer).setUint32(0, n, true);
    b.set([3, 4], 4);
    const r = parse(242, b);
    assert.equal(r.declaredBytesRaw, n);
    assert.equal(r.sdkDeclaredBytes, n | 0);
    assert.deepEqual(r.extensions, Uint8Array.of(3, 4));
  }
  for (let n = 0; n < 4; n++)
    assert.equal(parse(242, new Uint8Array(n)).reason, "short-known-prefix");
});
test("directory/file frames accept all fragment boundaries with complete raw names and metadata", () => {
  const rows = [
      bs1Frame(241, bs1Directory()),
      bs1Frame(242, Uint8Array.of(67, 0, 0, 0)),
      bs1Frame(243, bs1StoredBytes()),
      bs1Frame(244, new Uint8Array()),
    ],
    b = Uint8Array.from(rows.flatMap((r) => [...r]));
  for (let i = 0; i <= b.length; i++) {
    const d = v.createViatomBs1Decoder(),
      out = [...d.push(b.slice(0, i)), ...d.push(b.slice(i))];
    assert.deepEqual(
      out.map((f) => f.raw),
      rows,
    );
    assert.deepEqual(
      out.map((f) => v.decodeViatomBs1Data(f).kind),
      ["file-list", "file-start", "file-data", "file-end"],
    );
    assert.equal(d.finish().frames, 4);
  }
});
test("native directory repeated calls are separate snapshots; source header/error/short bodies preserved", async () => {
  const p = bs1RecordPeer(),
    c = v.createViatomBs1(p.options);
  await c.ready;
  assert.deepEqual(p.state.calls, []);
  const a = await c.getFileList(),
    b = await c.getFileList();
  assert.equal(a.data.files.length, 2);
  assert.equal(b.data.files.length, 2);
  assert.notStrictEqual(a.data, b.data);
  assert.equal(a.frame.counterRaw, 77);
  assert.equal(a.source.targetUserId, "fixture-owner");
  await c.close();
  const q = bs1RecordPeer({
      overrides: { 241: { payload: Uint8Array.of(1), packageType: 255 } },
    }),
    d = v.createViatomBs1(q.options);
  await assert.rejects(
    d.getFileList(),
    (e) =>
      e instanceof v.ViatomBs1QueryError &&
      e.response.data.reason === "incomplete-file-list" &&
      e.response.frame.packageTypeRaw === 255,
  );
  await d.close();
});
test("native GATT writes exact16-byte filename/zero offset, absolute offsets and finite acknowledged END with one file allocation", async () => {
  const p = bs1RecordPeer(),
    g = gattFixture("oxy2", v.viatomBs1Gatt, { peer: p }),
    c = v.createViatomBs1(g.options);
  await c.ready;
  const chunks = [];
  try {
    assert.equal(c.metadata().fileReadClosed, null);
    const r = await c.readFileContent("REC0000000000001", {
      onChunk: (x) => {
        chunks.push(x);
        x.raw.payload.fill(0);
      },
    });
    assert.strictEqual(r.data.content, r.download.bytes);
    assert.deepEqual(r.data.content, bs1StoredBytes());
    assert.equal(r.data.layout, "sdk139-uninterpreted-content");
    assert.equal(r.data.clockBasis, "not-established");
    assert.equal(r.data.integrity, "not-established");
    assert.equal(r.download.complete, true);
    assert.equal(r.download.start.command, 242);
    assert.equal(r.download.end.command, 244);
    assert.deepEqual(r.download.end.payload, Uint8Array.of(167));
    assert.equal(c.metadata().fileReadClosed, true);
    assert.equal(chunks.length, 7);
    assert.equal(chunks.at(-1).done, true);
    assert.deepEqual(p.state.offsets, [0, 11, 22, 33, 44, 55, 66]);
    assert.ok(p.state.writes.every((b) => b.length <= 20));
    assert.deepEqual(
      p.state.calls[0].slice(7, 23),
      new TextEncoder().encode("REC0000000000001"),
    );
    assert.deepEqual(p.state.calls[0].slice(23, 27), new Uint8Array(4));
    assert.equal(p.state.calls.at(-1)[1], 244);
    assert.equal(await c.read(), null);
  } finally {
    await c.close();
  }
});
test("raw directory selectors round-trip unknown/nonUTF8 bytes without SDK re-encoding/truncation", async () => {
  const raw = Uint8Array.of(
      255,
      128,
      65,
      0,
      66,
      32,
      0,
      32,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
    ),
    p = bs1RecordPeer({ directory: bs1Directory([raw]) }),
    c = v.createViatomBs1(p.options);
  const entry = (await c.getFileList()).data.files[0],
    pending = c.readFile(entry);
  entry.raw.fill(1);
  const r = await pending;
  assert.deepEqual(p.state.calls.find((b) => b[1] === 242).slice(7, 23), raw);
  assert.equal(r.name, "\uffff\uff80A\u0000B");
  assert.deepEqual(r.bytes, bs1StoredBytes());
  await c.close();
});
test("UTF8 names fit exact16 bytes; invalid names/entries and download policy reject before writes", async () => {
  const p = bs1RecordPeer(),
    c = v.createViatomBs1(p.options);
  await c.ready;
  for (const name of [
    "",
    ".",
    "..",
    "12345678901234567",
    "../x",
    "a/b",
    "a\\b",
    "a\0b",
    "\ud800",
    { raw: new Uint8Array(15) },
    { raw: new Uint8Array(17) },
    { raw: new Uint8Array(16) },
  ])
    await assert.rejects(c.readFile(name));
  for (const options of [
    { maxBytes: 0 },
    { maxChunks: 0 },
    { timeoutMs: 0 },
    { onChunk: 1 },
  ])
    await assert.rejects(c.readFile("A", options));
  assert.deepEqual(p.state.calls, []);
  const name = "é".repeat(8);
  await c.readFile(name);
  assert.deepEqual(
    p.state.calls[0].slice(7, 23),
    new TextEncoder().encode(name),
  );
  await c.close();
});
test("zero/oversize/short sizes, empty/overshoot chunks, chunk cap and observer errors attempt END and expose no complete file", async () => {
  const size = (n) => {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setUint32(0, n, true);
    return b;
  };
  for (const cfg of [
    { overrides: { 242: { payload: size(0) } } },
    { overrides: { 242: { payload: size(0xffffffff) } } },
    { overrides: { 242: { payload: Uint8Array.of(1, 2, 3) } } },
    { overrides: { 243: { payload: new Uint8Array() } } },
    { overrides: { 243: { payload: new Uint8Array(68) } } },
    { policy: { maxChunks: 1 } },
    { policy: { maxBytes: 66 } },
    {
      policy: {
        onChunk: () => {
          throw Error("observer");
        },
      },
    },
  ]) {
    const p = bs1RecordPeer(cfg),
      c = v.createViatomBs1(p.options);
    await assert.rejects(c.readFileContent("A", cfg.policy));
    assert.ok(p.state.calls.some((b) => b[1] === 244));
    assert.equal(c.metadata().fileReadClosed, true);
    await c.close();
  }
});
test("native status failures retain full response at each file stage, failed END never claims closed", async () => {
  for (const command of [242, 243, 244]) {
    const p = bs1RecordPeer({
        overrides: {
          [command]: { packageType: 9, payload: Uint8Array.of(99) },
        },
      }),
      c = v.createViatomBs1(p.options);
    await assert.rejects(
      c.readFile("A"),
      (e) =>
        e instanceof v.ViatomBs1QueryError &&
        e.code === "device" &&
        e.response.frame.command === command &&
        e.response.data.raw[0] === 99,
    );
    assert.equal(c.metadata().fileReadClosed, command === 244 ? false : true);
    await c.close();
  }
});
test("transfer shares one operation with queries; interleaved live/directory source data stays in passive FIFO", async () => {
  const p = bs1RecordPeer({ hold: 243 }),
    c = v.createViatomBs1(p.options),
    pending = c.readFile("A");
  await tick();
  await assert.rejects(c.getFileList(), (e) => e.code === "busy");
  p.emitRaw(bs1Frame(241, bs1Directory(["X"])));
  p.emitRaw(bs1Frame(2, new Uint8Array(20)));
  while (p.state.offsets.length < 7) {
    p.state.held();
    await tick();
  }
  p.state.held();
  await pending;
  assert.deepEqual(
    (await c.readBatch()).map((r) => r.data.kind),
    ["file-list", "realtime"],
  );
  await c.close();
});
test("total deadline, request deadline, per-transfer abort and close cancel withheld chunks without confirmed END", async () => {
  for (const mode of ["total", "request", "abort", "close"]) {
    const p = bs1RecordPeer({ hold: 243 }),
      c = v.createViatomBs1({
        ...p.options,
        timeoutMs: mode === "request" ? 10 : 100,
      }),
      ac = new AbortController(),
      pending = c.readFile("A", {
        timeoutMs: mode === "total" ? 10 : 1000,
        signal: ac.signal,
      });
    await tick();
    if (mode === "abort") ac.abort();
    if (mode === "close") void c.close();
    await assert.rejects(pending);
    assert.notEqual(c.metadata().fileReadClosed, true);
    await c.close();
  }
});
test("standalone FileContent snapshots all bytes with explicit missing schema/integrity/clock and bounded input", () => {
  const bytes = bs1StoredBytes(),
    r = v.decodeViatomBs1FileContent("A", bytes);
  bytes.fill(0);
  assert.deepEqual(r.content, bs1StoredBytes());
  assert.equal(r.fileName, "A");
  assert.equal(r.layout, "sdk139-uninterpreted-content");
  for (const b of [new Uint8Array(), new Uint8Array(68)])
    assert.throws(() => v.decodeViatomBs1FileContent("A", b, 67));
  assert.throws(() => v.decodeViatomBs1FileContent("", bs1StoredBytes()));
  if (typeof SharedArrayBuffer !== "undefined")
    assert.throws(() =>
      v.decodeViatomBs1FileContent(
        "A",
        new Uint8Array(new SharedArrayBuffer(1)),
      ),
    );
});
test("finite common native file downloads once, cleanly closes before exposure and provides original source/frames/bytes via api", async () => {
  const p = bs1RecordPeer(),
    d = createHealthApi({
      file: v.viatomBs1FileDevice(
        { events: true, profile: true },
        { native: { ...p.options, fileName: "A" } },
      ),
    }).device("file");
  try {
    await d.start({});
    assert.equal(p.state.closeCalls, 1);
    const calls = p.state.calls.length,
      e = await d.getEvents(),
      profile = await d.getProfile();
    assert.equal(e.data.events.done, true);
    assert.deepEqual(e.raw.data.content, bs1StoredBytes());
    assert.strictEqual(
      e.raw.data.content,
      d.api.connection().acquisition.download.bytes,
    );
    assert.equal(e.raw.source.targetUserId, "fixture-owner");
    assert.equal(e.raw.acquisition.metadata.fileReadClosed, true);
    assert.equal(profile.data.profile.byteLength, 67);
    assert.equal(profile.data.profile.clockBasis, "not-established");
    assert.equal((await d.getRespiration()).status, "unsupported");
    let n = 0;
    for await (const _ of d.stream("events")) n++;
    assert.equal(n, 1);
    assert.equal(p.state.calls.length, calls);
  } finally {
    await d.disconnect();
  }
});
test("saved finite file uses snapshotted bytes/source with no acquisition and same raw-file interface", async () => {
  const bytes = bs1StoredBytes(),
    p = bs1RecordPeer(),
    source = { ...p.options.source },
    definition = v.viatomBs1FileDevice(
      { events: true, profile: true },
      { bytes, fileName: "local.dat", source },
    );
  bytes.fill(0);
  source.targetUserId = "changed";
  const d = createHealthApi({ file: definition }).device("file");
  try {
    await d.start({});
    const e = await d.getEvents();
    assert.deepEqual(e.raw.data.content, bs1StoredBytes());
    assert.equal(e.raw.source.targetUserId, "fixture-owner");
    assert.equal(e.raw.acquisition, null);
    assert.equal(d.api.connection().acquisition, null);
    assert.equal((await d.getProfile()).data.profile.fileName, "local.dat");
  } finally {
    await d.disconnect();
  }
});
test("finite native handle rejects failed END and forced/late transport close before publishing a file", async () => {
  for (const cfg of [
    { overrides: { 244: { packageType: 9 } } },
    { closeForced: true },
    { closeHang: true },
  ]) {
    const p = bs1RecordPeer(cfg),
      d = createHealthApi({
        file: v.viatomBs1FileDevice(
          { events: true },
          { native: { ...p.options, closeTimeoutMs: 10, fileName: "A" } },
        ),
      }).device("file");
    try {
      await assert.rejects(d.start({}), (e) => e.name === "HealthStartError");
      assert.throws(() => d.api.connection());
      assert.equal(p.state.closeCalls, cfg.closeHang ? 2 : 1);
    } finally {
      await d.disconnect();
    }
  }
});
test("file mapping/input/download policies reject unsupported sensors, mixed modes and ignored options before I/O", () => {
  const p = bs1RecordPeer(),
    options = { native: { ...p.options, fileName: "A" } };
  for (const mapping of [
    {},
    { events: false },
    { respiration: true },
    { temperature: true },
  ])
    assert.throws(() => v.viatomBs1FileDevice(mapping, options));
  for (const input of [
    { ...options, bytes: bs1StoredBytes() },
    { ...options, fileName: "A" },
    { ...options, native: { ...options.native, deleteAfter: true } },
    {
      ...options,
      native: {
        ...options.native,
        download: { signal: new AbortController().signal },
      },
    },
    { ...options, native: { ...options.native, download: { maxChunks: 0 } } },
    { ...options, maxBytes: 0 },
  ])
    assert.throws(() => v.viatomBs1FileDevice({ events: true }, input));
  assert.deepEqual(p.state.calls, []);
});
test("parsed directories and passive file bodies use exact queue byte/text charge with one-byte-under rejection", async () => {
  for (const [command, body] of [
    [241, bs1Directory()],
    [242, Uint8Array.of(67, 0, 0, 0, 165)],
    [243, bs1StoredBytes()],
    [244, Uint8Array.of(9)],
  ]) {
    const p = bs1RecordPeer(),
      c = v.createViatomBs1(p.options);
    await c.ready;
    p.emitRaw(bs1Frame(command, body));
    const charge = c.stats().queuedBytes;
    assert.ok(charge > 0);
    if (command === 241) assert.equal(charge, 343);
    await c.close();
    const q = bs1RecordPeer(),
      d = v.createViatomBs1({ ...q.options, maxBufferedBytes: charge });
    await d.ready;
    q.emitRaw(bs1Frame(command, body));
    assert.equal((await d.read()).data.kind, parse(command, body).kind);
    assert.equal(d.stats().queuedBytes, 0);
    await d.close();
    const z = bs1RecordPeer(),
      e = v.createViatomBs1({ ...z.options, maxBufferedBytes: charge - 1 });
    await e.ready;
    z.emitRaw(bs1Frame(command, body));
    await assert.rejects(e.read(), (x) => x.code === "capacity");
    await e.close();
  }
});
