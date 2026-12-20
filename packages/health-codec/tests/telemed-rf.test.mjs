import test from "node:test";
import assert from "node:assert/strict";
import {
  openTelemedRf as open,
  decodeTelemedRfHeader as decode,
  telemedRfDevice,
} from "../dist/files/telemed.js";
import { createHealthApi } from "../dist/api/index.js";
import { rfFile, rfRecord } from "./telemed-rf-fixture.mjs";
test("RF0001/2/3/4 and explicit untagged source preserve every native scalar/header/geometry word", async () => {
  for (const format of [
    "RF0001",
    "RF0002",
    "RF0003",
    "RF0004",
    "untagged-rf",
  ]) {
    const f = rfFile(format),
      c = await open(f.bytes, { format }),
      r = await c.read(),
      h = r.frame.header,
      n = h.native;
    assert.equal(c.header.format, format);
    assert.equal(n.tx_frequency, 7500000);
    assert.equal(n.frame_rate_x100, 5251);
    assert.equal(n.Length_of_RF_row, 3);
    assert.equal(n.Number_of_RF_rows, 2);
    assert.equal(n.Sampling_period_ns, 25);
    assert.equal(n.sample_size, 16);
    assert.equal(n.start_depth, -7);
    assert.deepEqual([...h.beamGeometryWords], [0, 0, 0, -10, 20, -30]);
    assert.equal(n.source_ID, format === "untagged-rf" ? undefined : 1);
    assert.equal(n.number_of_frames, format === "untagged-rf" ? undefined : 0);
    assert.equal(r.frame.samples[3], 100);
    assert.deepEqual(h.raw, f.frames[0].bytes.slice(0, h.headerBytes));
    assert.deepEqual(r.frame.raw, f.frames[0].bytes);
    assert.equal(r.done, true);
    assert.equal((await c.read()).frame, null);
    await c.close();
  }
});
test("source4 planar I/Q applies to RF0002/3/4,while RF0001 stays single-plane and RF0002 source1 is not IQ", async () => {
  for (const format of ["RF0001", "RF0002", "RF0003", "RF0004"]) {
    const f = rfFile(format, [{ source: 4, bits: 32 }]),
      c = await open(f.bytes),
      frame = (await c.read()).frame;
    if (format === "RF0001") {
      assert.equal(frame.kind, "rf");
      assert.equal(frame.q, undefined);
      assert.deepEqual(frame.shape, [1, 2, 3]);
    } else {
      assert.equal(frame.kind, "iq");
      assert.deepEqual(frame.shape, [2, 2, 3]);
      assert.deepEqual([...frame.i], [0, 1, 2, 100, 101, 102]);
      assert.deepEqual([...frame.q], [1000, 1001, 1002, 1100, 1101, 1102]);
      assert.equal(frame.i.buffer, frame.raw.buffer);
      assert.equal(frame.q.buffer, frame.raw.buffer);
    }
    await c.close();
  }
  const f = rfFile("RF0002", [{ source: 1 }]),
    c = await open(f.bytes);
  assert.equal((await c.read()).frame.kind, "rf");
  await c.close();
});
test("all65536 signed16 patterns remain exact in both I/Q planes without normalization/reinterleaving", async () => {
  const f = rfFile("RF0004", [
      {
        source: 4,
        rows: 1,
        samples: 65536,
        value: (p, _r, s) => (p ? 32767 - s : s - 32768),
      },
    ]),
    c = await open(new Blob([f.bytes])),
    frame = (await c.read()).frame;
  for (let i = 0; i < 65536; i++) {
    assert.equal(frame.i[i], i - 32768);
    assert.equal(frame.q[i], 32767 - i);
  }
  assert.equal(frame.samples.length, 131072);
  await c.close();
});
test("each changing frame gets its own shape,source selection,frequency,geometry and planes", async () => {
  const f = rfFile("RF0004", [
      { rows: 1, samples: 2, seed: 7, tx: 1000000 },
      { rows: 3, samples: 4, source: 4, bits: 32, seed: 17, tx: 4000000 },
    ]),
    c = await open(f.bytes);
  assert.equal(c.header.firstFrame.native.Number_of_RF_rows, 1);
  const a = await c.read(),
    b = await c.read();
  assert.deepEqual(a.frame.shape, [1, 1, 2]);
  assert.deepEqual(b.frame.shape, [2, 3, 4]);
  assert.equal(a.frame.header.native.tx_frequency, 1000000);
  assert.equal(b.frame.header.native.tx_frequency, 4000000);
  assert.equal(b.frame.header.beamGeometryWords[0], -17);
  assert.equal(a.frame.samples[0], 7);
  assert.equal(b.done, true);
  assert.notEqual(a.frame.raw.buffer, b.frame.raw.buffer);
  await c.close();
});
test("requested frame counts0/99 are advisory;exact bytes determine finite completion", async () => {
  const f = rfFile("RF0003", [{ count: 0 }, { count: 99, seed: 7 }]),
    c = await open(f.bytes);
  assert.equal((await c.read()).done, false);
  const last = await c.read();
  assert.equal(last.done, true);
  assert.equal(last.frame.header.native.number_of_frames, 99);
  assert.equal(c.stats().nextFrame, 2);
  await c.close();
});
test("native row timestamps preserve unsigned32 range,repeats,reversals and host-only unit labels", async () => {
  const f = rfFile("RF0004", [
    { rows: 4, timestamps: [0xffffffff, 0x80000000, 0, 0] },
  ]);
  for (const rowTimestampUnit of [
    "unresolved",
    "samples",
    "microseconds",
    "native-ticks",
  ]) {
    const c = await open(f.bytes, { rowTimestampUnit }),
      frame = (await c.read()).frame;
    assert.deepEqual(
      [...frame.header.rowTimestamps],
      [4294967295, 2147483648, 0, 0],
    );
    assert.equal(frame.header.rowTimestampUnit, rowTimestampUnit);
    assert.equal(
      frame.header.rowTimestampUnitSource,
      rowTimestampUnit === "unresolved" ? "unresolved" : "caller",
    );
    assert.equal("timestamp" in frame, false);
    await c.close();
  }
  const no = rfRecord("RF0002");
  assert.equal(
    decode(no.bytes.slice(0, no.headerBytes), "RF0002").rowTimestamps,
    undefined,
  );
});
test("auto never guesses untagged files or unknown tags,and explicit tag hints must match", async () => {
  const f = rfFile("untagged-rf");
  await assert.rejects(open(f.bytes), { code: "unsupported" });
  const known = rfFile("RF0004");
  await assert.rejects(open(known.bytes, { format: "RF0003" }), {
    code: "unsupported",
  });
  const wrong = known.bytes.slice();
  wrong[5] = 53;
  await assert.rejects(open(wrong), { code: "unsupported" });
  assert.throws(() => decode(new Uint8Array(44), "auto"), { code: "input" });
});
test("setup reads only first metadata,and demand/EOF add no payload or index history", async () => {
  const f = rfFile("RF0004", [
      { rows: 2, samples: 100 },
      { rows: 1, samples: 50 },
    ]),
    reads = [],
    c = await open({
      size: f.bytes.length,
      read: async (o, n) => {
        reads.push([o, n]);
        return f.bytes.slice(o, o + n);
      },
      custom: () => 7,
    });
  assert.equal(c.stats().framesRead, 0);
  assert.deepEqual(reads, [
    [0, 6],
    [6, 44],
    [50, f.frames[0].headerBytes - 44],
  ]);
  assert.equal(c.api.source().custom(), 7);
  await c.read();
  await c.read();
  const after = reads.length;
  await c.read();
  await c.read();
  assert.equal(reads.length, after);
  assert.equal(c.stats().cachedIndexEntries, 0);
  await c.close();
});
test("header-only positional scans and seeks leave no index cache and invalid EOF indices keep the session open", async () => {
  const f = rfFile("RF0004", [
      { rows: 1, samples: 2, seed: 3 },
      { rows: 3, samples: 1, seed: 9 },
      { rows: 0, samples: 0 },
    ]),
    reads = [],
    c = await open({
      size: f.bytes.length,
      read: async (o, n) => {
        reads.push([o, n]);
        return f.bytes.slice(o, o + n);
      },
    });
  assert.equal((await c.readFrame(1)).samples[0], 9);
  assert.equal(c.stats().nextFrame, 0);
  await c.seek(2);
  assert.equal((await c.read()).frame.index, 2);
  assert.equal(c.stats().cachedIndexEntries, 0);
  const count = reads.length;
  await c.seek(0);
  assert.equal(reads.length, count);
  assert.equal((await c.read()).frame.index, 0);
  await assert.rejects(c.readFrame(8), { code: "input" });
  assert.equal(c.closed, false);
  await assert.rejects(c.seek(8), { code: "input" });
  assert.equal(c.closed, false);
  await c.seek(3);
  assert.equal((await c.read()).done, true);
  await c.close();
});
test("tagged/explicit empty files and zero-payload records remain finite without empty loops", async () => {
  for (const format of ["RF0004", "untagged-rf"]) {
    const empty = rfFile(format, []),
      c = await open(empty.bytes, { format, maxFrames: 0 });
    assert.equal(c.header.firstFrame, null);
    assert.equal((await c.read()).done, true);
    await c.close();
  }
  const f = rfFile("RF0004", [
      { rows: 0, samples: 2147483647 },
      { rows: 2, samples: 0 },
    ]),
    c = await open(f.bytes);
  assert.equal((await c.read()).frame.samples.length, 0);
  assert.equal((await c.read()).frame.samples.length, 0);
  assert.equal((await c.read()).done, true);
  await c.close();
});
test("bad declared sizes/negative dimensions/bit widths/partial tails and source capacity fail before payload allocation", async () => {
  const f = rfFile("RF0004");
  for (const [word, value, code] of [
    [1, 43, "format"],
    [2, 1, "format"],
    [6, -1, "format"],
    [9, 8, "unsupported"],
  ]) {
    const bytes = f.bytes.slice();
    new DataView(bytes.buffer).setInt32(6 + word * 4, value, true);
    await assert.rejects(open(bytes), { code });
  }
  for (const limits of [
    { maxFileBytes: f.bytes.length - 1 },
    { maxFrameBytes: f.frames[0].payloadBytes - 1 },
    { maxHeaderBytes: f.frames[0].headerBytes - 1 },
    { maxFrames: 0 },
  ])
    await assert.rejects(open(f.bytes, limits), { code: "capacity" });
  await assert.rejects(open(f.bytes.slice(0, -1)), { code: "truncated" });
  const tail = await open(new Uint8Array([...f.bytes, 1]));
  assert.equal((await tail.read()).done, false);
  await assert.rejects(tail.read(), { code: "truncated" });
  await tail.close();
  const big = f.bytes.slice(),
    d = new DataView(big.buffer);
  d.setInt32(6 + 6 * 4, 2147483647, true);
  d.setInt32(6 + 7 * 4, 2147483647, true);
  await assert.rejects(open(big), { code: "capacity" });
  const cap = await open(rfFile("RF0004", [{}, {}]).bytes, { maxFrames: 1 });
  await cap.read();
  await assert.rejects(cap.read(), { code: "capacity" });
  await cap.close();
});
test("complete header snapshots and frame views have owned source-independent bytes", async () => {
  const f = rfFile("RF0004"),
    c = await open(f.bytes);
  f.bytes.fill(0);
  const frame = (await c.read()).frame;
  assert.equal(frame.samples[1], 1);
  assert.equal(frame.samples.buffer, frame.payload.buffer);
  assert.equal(frame.header.beamGeometryWords.buffer, frame.raw.buffer);
  const h = decode(frame.header.raw, "RF0004");
  frame.header.raw.fill(0);
  assert.equal(h.native.tx_frequency, 7500000);
  assert.equal(h.beamGeometryWords[3], -10);
  await c.close();
  assert.equal(frame.samples[1], 1);
});
test("busy reads reject without closing and late deadline/abort completions cannot resume the cursor", async () => {
  const f = rfFile("RF0004");
  let release,
    block = false;
  const c = await open({
    size: f.bytes.length,
    read: async (o, n) =>
      block
        ? new Promise((r) => (release = () => r(f.bytes.slice(o, o + n))))
        : f.bytes.slice(o, o + n),
  });
  block = true;
  const pending = c.read();
  await assert.rejects(c.read(), { code: "busy" });
  assert.equal(c.closed, false);
  block = false;
  release();
  await pending;
  await c.close();
  for (const abort of [false, true]) {
    const life = new AbortController();
    let unblock,
      stall = false;
    const r = await open(
      {
        size: f.bytes.length,
        read: async (o, n) =>
          stall
            ? new Promise(
                (resolve) => (unblock = () => resolve(f.bytes.slice(o, o + n))),
              )
            : f.bytes.slice(o, o + n),
      },
      { signal: life.signal, timeoutMs: 15, closeTimeoutMs: 5 },
    );
    stall = true;
    const p = r.read();
    if (abort) life.abort();
    await assert.rejects(p, (e) =>
      ["aborted", "closed", "deadline"].includes(e.code),
    );
    unblock();
    await new Promise((resolve) => setTimeout(resolve, 1));
    assert.equal(r.stats().nextFrame, 0);
    assert.equal(r.stats().framesRead, 0);
    assert.equal(r.closed, true);
    await r.close();
  }
});
test("common profile/imaging streams preserve concrete native tools and host-pinned timing labels", async () => {
  const f = rfFile("RF0004", [{ source: 1 }, { source: 4 }]),
    source = {
      size: f.bytes.length,
      read: async (o, n) => f.bytes.slice(o, o + n),
      tool: () => 7,
    };
  let closes = 0;
  const def = telemedRfDevice({
      rowTimestampUnit: "samples",
      open: ({ id }) => {
        assert.equal(id, 9);
        return {
          input: source,
          close() {
            closes++;
          },
        };
      },
    }),
    d = createHealthApi({ rf: def }).device("rf");
  await d.start({ id: 9 });
  assert.equal(
    (await d.getProfile()).data.profile.firstFrame.rowTimestampUnit,
    "samples",
  );
  assert.equal(d.api.connection().api.source().tool(), 7);
  const kinds = [];
  for await (const r of d.stream("imaging")) {
    assert.equal(r.status, "ok");
    kinds.push(r.data.imaging.kind);
  }
  assert.deepEqual(kinds, ["rf", "iq"]);
  await d.disconnect();
  assert.equal(closes, 1);
  assert.equal(def.getEeg, undefined);
});
test("4097 variable records retain no decoded frame or index history", async () => {
  const f = rfFile(
      "RF0004",
      Array.from({ length: 4097 }, (_, i) => ({
        rows: (i % 2) + 1,
        samples: i % 3,
        seed: i,
        source: i % 2 ? 4 : 1,
      })),
    ),
    c = await open(new Blob([f.bytes]));
  for (let i = 0; i < 4097; i++) {
    const r = await c.read();
    assert.equal(r.frame.index, i);
    assert.equal(r.frame.header.native.Number_of_RF_rows, (i % 2) + 1);
    assert.equal(r.frame.header.native.Length_of_RF_row, i % 3);
    assert.equal(r.done, i === 4096);
  }
  assert.equal(c.stats().cachedFrames, 0);
  assert.equal(c.stats().cachedIndexEntries, 0);
  await c.close();
});
