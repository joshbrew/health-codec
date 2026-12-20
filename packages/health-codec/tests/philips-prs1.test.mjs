import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import {
  openPhilipsPrs1,
  connectPhilipsPrs1,
  philipsPrs1Device,
} from "../dist/files/philips-pap.js";
import {
  prs1Source as source,
  prs1Vectors as vectors,
  prs1Bytes as bytes,
  prs1Boundary as boundary,
  joinPrs1 as join,
  prs1HeaderEdit as edit,
} from "./fixtures/philips-prs1.mjs";
const signal = () => new AbortController().signal;
const connect = (input, more = {}) =>
  connectPhilipsPrs1(
    undefined,
    { source, open: () => ({ input }), ...more },
    signal(),
  );
test("all7 independent Python vectors retain raw envelope/body/CRC bytes and unsigned native words", async () => {
  for (const [name, v] of Object.entries(vectors)) {
    const raw = bytes(name),
      f = await openPhilipsPrs1(raw);
    try {
      assert.equal(f.metadata().verifiedChunks, 0);
      const c = await f.read();
      assert.deepEqual(c.raw, raw);
      assert.equal(Buffer.from(c.payload).toString("hex"), v.payloadHex);
      assert.equal(Buffer.from(c.header.raw).toString("hex"), v.headerHex);
      assert.equal(c.integrity.calculated, v.crc);
      assert.equal(c.integrity.stored, v.crc);
      assert.equal(c.integrity.scope, "payload-only");
      assert.equal(c.header.checksum.matched, true);
      assert.equal(c.header.sessionId, v.sessionId);
      assert.equal(c.header.timestampSeconds, v.timestampSeconds);
      assert.equal(c.header.headerBytes, v.headerBytes);
      assert.equal(c.endOffset, v.blockBytes);
      assert.equal(f.metadata().done, true);
      assert.equal(await f.read(), null);
      assert.strictEqual(c.payload.buffer, c.raw.buffer);
      assert.strictEqual(c.header.raw.buffer, c.raw.buffer);
      assert.strictEqual(c.integrity.raw.buffer, c.raw.buffer);
    } finally {
      f.close();
    }
  }
  assert.equal(vectors.normal2.crc, 0x2189);
});
test("V3 normal header pairs retain duplicates,unknown codes,zero sizes and source order without splitting body records", async () => {
  const f = await openPhilipsPrs1(bytes("normal3"));
  try {
    const c = await f.read();
    assert.equal(c.header.layout, "normal-v3");
    assert.deepEqual(
      c.header.headerBlock.map((p) => [p.code, p.size]),
      [
        [0, 2],
        [7, 3],
        [7, 4],
        [255, 0],
      ],
    );
    assert.deepEqual(c.header.duplicateHeaderCodes, [7]);
    assert.equal(c.header.interval, null);
    assert.deepEqual([...c.payload], [0, 255, 1, 128, 127]);
    assert.deepEqual([...c.header.headerBlock[2].raw], [7, 4]);
  } finally {
    f.close();
  }
});
test("interval hints preserve duplicate/out-of-order kinds,unusual sample bits,zero cadence and partial advertised intervals", async () => {
  for (const name of ["interval2", "interval3"]) {
    const f = await openPhilipsPrs1(bytes(name));
    try {
      const c = await f.read(),
        i = c.header.interval;
      assert.equal(c.header.headerBlock, null);
      assert.deepEqual(c.header.duplicateHeaderCodes, []);
      assert.equal(i.count, 3);
      assert.equal(c.payload.length, 5);
      if (name === "interval2") {
        assert.deepEqual(
          i.signals.map((s) => s.kind),
          [7, 7],
        );
        assert.deepEqual(
          i.signals.map((s) => s.samplesPerInterval),
          [2, 3],
        );
        assert.deepEqual(
          i.signals.map((s) => s.sampleBitsHint),
          [null, null],
        );
        assert.equal(i.nominalDurationSeconds, 6);
        assert.equal(i.trailingByte, 126);
      } else {
        assert.deepEqual(
          i.signals.map((s) => s.kind),
          [3, 9],
        );
        assert.deepEqual(
          i.signals.map((s) => s.sampleBitsHint),
          [8, 16],
        );
        assert.equal(i.seconds, 0);
        assert.equal(i.nominalDurationSeconds, 0);
        assert.equal(i.trailingByte, 255);
      }
    } finally {
      f.close();
    }
  }
});
test("CRC scope is payload-only:an independently corrected header can change while the original body CRC remains valid", async () => {
  for (const name of ["normal2", "normal3"]) {
    const original = bytes(name),
      changed = edit(original, 11, original[11] ^ 1),
      f = await openPhilipsPrs1(changed);
    try {
      const c = await f.read();
      assert.equal(c.integrity.calculated, vectors[name].crc);
      assert.notEqual(
        c.header.timestampSeconds,
        vectors[name].timestampSeconds,
      );
      assert.equal(c.integrity.matched, true);
    } finally {
      f.close();
    }
  }
});
test("setup verifies only the first header;each demand validates exactly one body and never reads ahead while held", async () => {
  const first = bytes("normal3"),
    input = join(first, first),
    reads = [],
    c = connect({
      size: input.length,
      read: async (at, n) => {
        reads.push([at, n]);
        return input.slice(at, at + n);
      },
    });
  await c.ready;
  try {
    assert.equal(c.metadata().verifiedChunks, 0);
    assert.ok(reads.every(([at, n]) => at + n <= vectors.normal3.headerBytes));
    const before = reads.length;
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(reads.length, before);
    const a = await c.read();
    assert.equal(a.chunk.index, 0);
    assert.equal(a.done, false);
    assert.equal(c.metadata().nextOffset, first.length);
    const held = reads.length;
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(reads.length, held);
    const b = await c.read();
    assert.equal(b.chunk.index, 1);
    assert.equal(b.chunk.offset, first.length);
    assert.equal(b.done, true);
    assert.equal(c.metadata().verifiedChunks, 2);
    await assert.rejects(c.read(), (e) => e.code === "closed");
  } finally {
    await c.close();
  }
});
test("finite common profile and native tools preserve source/header/body;there are no invented sleep or respiration getters", async () => {
  let opens = 0,
    closes = 0;
  const input = join(bytes("normal3"), bytes("normal3")),
    d = createHealthApi({
      pap: philipsPrs1Device({
        source,
        expected: {
          fileVersion: 3,
          family: 0,
          familyVersion: 6,
          extension: 1,
          headerType: 0,
        },
        open: () => {
          opens++;
          return {
            input,
            close: () => {
              closes++;
            },
          };
        },
      }),
    }).device("pap");
  assert.equal(opens, 0);
  await d.start(undefined);
  try {
    const it = d.stream("profile"),
      a = await it.next();
    assert.equal(a.value.data.profile.kind, "philips-prs1-chunk");
    assert.equal(a.value.raw.source.targetUserId, "synthetic-owner");
    assert.equal(a.value.raw.source.deviceId, "host-selected-pap");
    assert.equal(
      a.value.data.profile.integrity.algorithm,
      "crc32-mpeg2-zero-extended-bytes",
    );
    await it.next();
    assert.equal((await it.next()).done, true);
    assert.equal(d.api.stats().pulls, 2);
    assert.equal(d.api.connection().metadata().firstHeader.familyVersion, 6);
    assert.equal((await d.getSleep()).status, "unsupported");
    assert.equal((await d.getRespiration()).status, "unsupported");
    assert.equal(d.specific, undefined);
  } finally {
    await d.disconnect();
  }
  assert.equal(opens, 1);
  assert.equal(closes, 1);
});
test("literal selectors and metadata snapshots cannot be mutated to retarget a registered source", async () => {
  const expected = {
      fileVersion: 3,
      family: 0,
      familyVersion: 6,
      extension: 1,
    },
    d = createHealthApi({
      p: philipsPrs1Device({
        source,
        expected,
        open: () => ({ input: join(bytes("normal3"), bytes("normal3")) }),
      }),
    }).device("p");
  expected.family = 7;
  await d.start(undefined);
  try {
    const metadata = d.api.connection().metadata();
    metadata.firstHeader.family = 9;
    metadata.expected.family = 8;
    const a = await d.getProfile();
    a.data.profile.header.family = 11;
    a.data.profile.header.raw.fill(0);
    const b = await d.getProfile();
    assert.equal(b.data.profile.header.family, 0);
    assert.equal(d.api.connection().metadata().firstHeader.family, 0);
  } finally {
    await d.disconnect();
  }
});
test("exact version/family/extension/session pins apply to every header without inferring a device model", async () => {
  for (const expected of [
    { fileVersion: 2 },
    { headerType: 1 },
    { family: 1 },
    { familyVersion: 5 },
    { extension: 5 },
    { sessionId: 1 },
  ]) {
    const c = connect(bytes("normal3"), { expected });
    await assert.rejects(c.ready, (e) => e.code === "format");
    await c.close();
  }
});
test("default mixed-file fence and explicit per-chunk policy both keep session/timestamp words untouched", async () => {
  const first = bytes("normal3"),
    other = edit(first, 6, 2),
    strict = await openPhilipsPrs1(join(first, other));
  await strict.read();
  await assert.rejects(strict.read(), (e) => e.code === "format");
  strict.close();
  const mixed = await openPhilipsPrs1(join(first, other), {
    consistency: "per-chunk",
  });
  try {
    assert.equal((await mixed.read()).header.extension, 1);
    assert.equal((await mixed.read()).header.extension, 2);
  } finally {
    mixed.close();
  }
  const pinned = await openPhilipsPrs1(join(first, other), {
    consistency: "per-chunk",
    expected: { extension: 1 },
  });
  await pinned.read();
  await assert.rejects(pinned.read(), (e) => e.code === "format");
  pinned.close();
});
test("a bad additive header rejects before any payload read and closes the acquired native handle once", async () => {
  const raw = bytes("normal3");
  raw[vectors.normal3.headerBytes - 1] ^= 1;
  let closes = 0;
  const reads = [],
    c = connect(raw, {
      open: () => ({
        input: {
          size: raw.length,
          read: async (at, n) => {
            reads.push([at, n]);
            return raw.slice(at, at + n);
          },
        },
        close: () => {
          closes++;
        },
      }),
    });
  await assert.rejects(c.ready, (e) => e.code === "format");
  await c.close();
  assert.equal(closes, 1);
  assert.ok(reads.every(([at, n]) => at + n <= vectors.normal3.headerBytes));
});
test("bad v2/v3 payload CRC never yields data or resynchronizes into the next valid chunk", async () => {
  for (const name of ["normal2", "normal3"]) {
    const raw = bytes(name);
    raw[raw.length - 1] ^= 1;
    let closes = 0;
    const c = connect(join(raw, bytes(name)), {
      open: () => ({
        input: join(raw, bytes(name)),
        close: () => {
          closes++;
        },
      }),
    });
    await c.ready;
    await assert.rejects(
      c.read(),
      (e) => e.code === "format" && !e.message.includes("synthetic"),
    );
    await c.close();
    assert.equal(closes, 1);
  }
});
test("empty files have an explicit done/null reading and no fabricated chunks or timestamps", async () => {
  const c = connect(new Uint8Array());
  await c.ready;
  try {
    assert.equal(c.metadata().firstHeader, null);
    assert.equal(c.metadata().verifiedChunks, 0);
    const r = await c.read();
    assert.equal(r.chunk, null);
    assert.equal(r.done, true);
  } finally {
    await c.close();
  }
});
test("short,partial,trailing and out-of-block layouts fail rather than skipping or repairing bytes", async () => {
  for (const raw of [
    bytes("normal3").slice(0, 14),
    bytes("normal3").slice(0, -1),
    edit(bytes("normal3"), 1, 0),
    edit(bytes("interval3"), 18, 200),
  ]) {
    await assert.rejects(openPhilipsPrs1(raw), (e) =>
      ["format", "truncated", "capacity"].includes(e.code),
    );
  }
  const f = await openPhilipsPrs1(
    join(bytes("normal3"), Uint8Array.of(0, 0, 0)),
  );
  await f.read();
  await assert.rejects(f.read(), (e) => e.code === "truncated");
  f.close();
});
test("unsupported envelope versions/types and invalid selectors are explicit;unknown family/body bytes can remain opaque", async () => {
  for (const raw of [
    edit(bytes("normal2"), 0, 1),
    edit(bytes("normal2"), 3, 2),
  ])
    await assert.rejects(openPhilipsPrs1(raw), (e) => e.code === "unsupported");
  for (const expected of [
    { fileVersion: 4 },
    { headerType: 2 },
    { family: -1 },
    { sessionId: 2 ** 32 },
    { unknown: 1 },
    { family: undefined },
  ])
    await assert.rejects(
      openPhilipsPrs1(bytes("normal3"), { expected }),
      (e) => e.code === "input",
    );
  const raw = edit(edit(bytes("normal3"), 4, 255), 6, 255),
    f = await openPhilipsPrs1(raw);
  try {
    const c = await f.read();
    assert.equal(c.header.family, 255);
    assert.equal(c.header.extension, 255);
    assert.deepEqual(
      c.payload,
      bytes("normal3").slice(vectors.normal3.headerBytes, -4),
    );
  } finally {
    f.close();
  }
});
test("file/chunk/header/entry/signal budgets reject before their unbounded ranges are read", async () => {
  let reads = 0;
  await assert.rejects(
    openPhilipsPrs1(
      {
        size: 999999,
        read: async () => {
          reads++;
          throw Error("must not read");
        },
      },
      { maxFileBytes: 100 },
    ),
    (e) => e.code === "capacity",
  );
  assert.equal(reads, 0);
  for (const [name, extra] of [
    ["normal3", { maxChunkBytes: 18 }],
    ["normal3", { maxHeaderBytes: 16 }],
    ["normal3", { maxHeaderEntries: 1 }],
    ["interval3", { maxSignals: 1 }],
  ])
    await assert.rejects(
      openPhilipsPrs1(bytes(name), extra),
      (e) => e.code === "capacity",
    );
  const f = await openPhilipsPrs1(join(bytes("normal3"), bytes("normal3")), {
    maxChunks: 1,
  });
  await f.read();
  await assert.rejects(f.read(), (e) => e.code === "capacity");
  f.close();
});
test("physical16-bit block maximum and255 descriptor/header-entry bounds are covered by independent binary vectors", async () => {
  const huge = await openPhilipsPrs1(boundary("max-chunk"));
  try {
    const c = await huge.read();
    assert.equal(c.raw.length, 65535);
    assert.equal(c.payload.length, 65517);
    assert.equal(c.integrity.matched, true);
  } finally {
    huge.close();
  }
  await assert.rejects(
    openPhilipsPrs1(boundary("max-pairs")),
    (e) => e.code === "capacity",
  );
  const p = await openPhilipsPrs1(boundary("max-pairs"), {
    maxHeaderEntries: 255,
  });
  try {
    const c = await p.read();
    assert.equal(c.header.headerBlock.length, 255);
    assert.equal(c.header.headerBytes, 527);
  } finally {
    p.close();
  }
  await assert.rejects(
    openPhilipsPrs1(boundary("max-signals")),
    (e) => e.code === "capacity",
  );
  const s = await openPhilipsPrs1(boundary("max-signals"), { maxSignals: 255 });
  try {
    const c = await s.read();
    assert.equal(c.header.interval.signals.length, 255);
    assert.equal(c.header.headerBytes, 1041);
  } finally {
    s.close();
  }
});
test("native exclusive cursor rejects concurrent demand without duplicating the pending body", async () => {
  const raw = bytes("normal3");
  let resume;
  const c = connect({
    size: raw.length,
    read: async (at, n) => {
      if (at === vectors.normal3.headerBytes)
        await new Promise((r) => {
          resume = r;
        });
      return raw.slice(at, at + n);
    },
  });
  await c.ready;
  try {
    const a = c.read();
    await assert.rejects(c.read(), (e) => e.code === "busy");
    resume();
    assert.equal((await a).chunk.index, 0);
  } finally {
    await c.close();
  }
});
test("memory inputs and range callback identity are pinned;Node Buffer ranges produce ordinary native byte arrays", async () => {
  await assert.rejects(
    openPhilipsPrs1({
      size: 100,
      read: async () => {
        throw Error("private-patient-file");
      },
    }),
    (e) => e.code === "source-error" && !e.message.includes("private"),
  );
  const raw = bytes("normal3"),
    f = await openPhilipsPrs1(raw);
  raw.fill(0);
  try {
    assert.equal((await f.read()).integrity.matched, true);
  } finally {
    f.close();
  }
  const b = bytes("normal3"),
    range = {
      size: b.length,
      read: async (at, n) => Buffer.from(b.subarray(at, at + n)),
    },
    r = await openPhilipsPrs1(range);
  range.read = async () => {
    throw Error("retargeted");
  };
  try {
    const c = await r.read();
    assert.strictEqual(
      Object.getPrototypeOf(c.header.headerBlock[0].raw),
      Uint8Array.prototype,
    );
    assert.strictEqual(Object.getPrototypeOf(c.raw), Uint8Array.prototype);
  } finally {
    r.close();
  }
});
test("pre-abort does not open;mid-read abort acknowledges ownership and prevents data delivery", async () => {
  const life = new AbortController();
  life.abort();
  let opens = 0;
  assert.throws(() =>
    connectPhilipsPrs1(
      undefined,
      {
        source,
        open: () => {
          opens++;
          return { input: bytes("normal3") };
        },
      },
      life.signal,
    ),
  );
  assert.equal(opens, 0);
  const live = new AbortController(),
    raw = bytes("normal3");
  let release,
    closes = 0;
  const c = connectPhilipsPrs1(
    undefined,
    {
      source,
      open: () => ({
        input: {
          size: raw.length,
          read: async (at, n) => {
            if (at === vectors.normal3.headerBytes)
              await new Promise((r) => {
                release = r;
              });
            return raw.slice(at, at + n);
          },
        },
        close: () => {
          closes++;
        },
      }),
    },
    live.signal,
  );
  await c.ready;
  const pending = c.read();
  live.abort();
  release();
  await assert.rejects(pending, (e) => e.code === "aborted");
  await c.close();
  assert.equal(closes, 1);
});
test("deadline covers a late native opener and releases its eventual handle exactly once", async () => {
  let resolve,
    closes = 0;
  const c = connect(undefined, {
    open: () =>
      new Promise((r) => {
        resolve = r;
      }),
    timeoutMs: 5,
    closeTimeoutMs: 100,
  });
  await assert.rejects(c.ready, (e) => e.code === "deadline");
  resolve({
    input: bytes("normal3"),
    close: () => {
      closes++;
    },
  });
  assert.equal((await c.close()).forced, false);
  await c.close();
  assert.equal(closes, 1);
});
test("forced native close remains visible and closed parser buffers are no longer accessible", async () => {
  let closes = 0;
  const c = connect(bytes("normal3"), {
    open: () => ({
      input: bytes("normal3"),
      close: () => {
        closes++;
        return { forced: true };
      },
    }),
  });
  await c.ready;
  assert.equal((await c.close()).forced, true);
  assert.throws(
    () => c.metadata(),
    (e) => e.code === "closed",
  );
  await c.close();
  assert.equal(closes, 1);
});
test("early stream return releases its consumer lease without prefetch or reopening the source", async () => {
  let opens = 0;
  const d = createHealthApi({
    p: philipsPrs1Device({
      source,
      open: () => {
        opens++;
        return { input: join(bytes("normal3"), bytes("normal3")) };
      },
    }),
  }).device("p");
  await d.start(undefined);
  try {
    const it = d.stream("profile");
    await it.next();
    await it.return();
    assert.equal((await d.getProfile()).data.profile.index, 1);
    assert.equal(d.api.stats().pulls, 2);
    assert.equal(opens, 1);
  } finally {
    await d.disconnect();
  }
});
