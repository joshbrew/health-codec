import test from "node:test";
import assert from "node:assert/strict";
import {
  openClariusRaw,
  decodeClariusRawHeader,
  clariusRawDevice,
} from "../dist/files/clarius.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  clariusRawFixture as fixture,
  clariusRangeSource as source,
} from "./clarius-fixture.mjs";
test("five native header words preserve changed/unknown IDs and uint32 boundaries", () => {
  const b = fixture({
    id: 0xffffffff,
    frames: 0,
    lines: 0,
    samples: 0xffffffff,
    width: 4,
  });
  const h = decodeClariusRawHeader(b);
  assert.equal(h.id, 4294967295);
  assert.equal(h.numFrames, 0);
  assert.equal(h.numSamplesPerLine, 4294967295);
  assert.ok(Object.isFrozen(h));
  assert.throws(() => decodeClariusRawHeader(new Uint8Array(19)), {
    code: "truncated",
  });
  assert.throws(() => decodeClariusRawHeader(new Uint8Array(21)), {
    code: "format",
  });
  const zip = new Uint8Array(20);
  zip.set([0x50, 0x4b, 3, 4]);
  assert.throws(() => decodeClariusRawHeader(zip), { code: "unsupported" });
});
test("RF,envelope,IQ and explicit per-channel hints share exact line/sample/component layout without ID-based mapping", async () => {
  for (const [kind, width] of [
    ["rf", 2],
    ["envelope", 1],
    ["iq", 4],
    ["channel-rf", 2],
  ]) {
    const c = await openClariusRaw(fixture({ id: 0xfefefefe, width }), {
        kind,
      }),
      r = await c.read();
    assert.equal(r.frame.kind, kind);
    assert.deepEqual(r.frame.shape, [2, 4, width === 4 ? 2 : 1]);
    assert.equal(r.frame.timestampNs, 9007199254740993n);
    assert.equal(r.frame.samples[3], 3);
    assert.equal(r.frame.header.id, 0xfefefefe);
    assert.equal(r.frame.raw.length, 8 + 2 * 4 * width);
    assert.equal(r.frame.rawHeader.length, 20);
    assert.ok(
      r.frame.samples instanceof (width === 1 ? Uint8Array : Int16Array),
    );
    assert.equal(r.frame.samples.buffer, r.frame.raw.buffer);
    await c.close();
  }
  const native = await openClariusRaw(fixture({ width: 4 }));
  const r = await native.read();
  assert.equal(r.frame.encoding, "int16-pairs-le");
  assert.deepEqual(r.frame.components, ["component0", "component1"]);
  await native.close();
});
test("all65536 signed16 bit patterns and unsigned envelope bytes stay exact,without scaling or filtering", async () => {
  const c = await openClariusRaw(
      fixture({
        frames: 1,
        lines: 1,
        samples: 65536,
        value: (_, j) => j - 32768,
      }),
      { kind: "rf" },
    ),
    r = await c.read();
  for (let j = 0; j < 65536; j++) assert.equal(r.frame.samples[j], j - 32768);
  assert.equal(r.done, true);
  await c.close();
  const e = await openClariusRaw(
    fixture({
      frames: 1,
      lines: 1,
      samples: 256,
      width: 1,
      value: (_, j) => j,
    }),
    { kind: "envelope" },
  );
  assert.deepEqual(
    (await e.read()).frame.samples,
    Uint8Array.from({ length: 256 }, (_, i) => i),
  );
  await e.close();
});
test("native uint64 timestamps preserve full unsigned range,reversals and zero without UTC inference", async () => {
  const values = [(1n << 64n) - 1n, 0n, 9007199254740993n],
    c = await openClariusRaw(fixture({ time: (i) => values[i] }));
  for (const value of values)
    assert.equal((await c.read()).frame.timestampNs, value);
  assert.equal((await c.read()).frame, null);
  await c.close();
});
test("setup reads only20 bytes;each demand reads one frame with no prefetch/history and repeated EOF is immediate", async () => {
  const s = source(fixture()),
    c = await openClariusRaw(s, { kind: "rf" });
  assert.deepEqual(s.reads, [[0, 20]]);
  const r = await c.read();
  assert.equal(r.frame.index, 0);
  assert.deepEqual(s.reads, [
    [0, 20],
    [20, 24],
  ]);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(s.reads.length, 2);
  await c.read();
  await c.read();
  const n = s.reads.length;
  assert.deepEqual(await c.read(), {
    header: c.header,
    frame: null,
    done: true,
  });
  await c.read();
  assert.equal(s.reads.length, n);
  assert.equal(c.stats().cachedFrames, 0);
  await c.close();
  assert.equal(c.stats().framesRead, 3);
});
test("seek and positional native reads do not scan predecessors or change the independent cursor", async () => {
  const s = source(fixture({ frames: 100 })),
    c = await openClariusRaw(s);
  await c.seek(90);
  assert.equal(s.reads.length, 1);
  const direct = await c.readFrame(4);
  assert.equal(direct.index, 4);
  assert.equal(c.stats().nextFrame, 90);
  assert.equal((await c.read()).frame.index, 90);
  assert.equal(s.reads.length, 3);
  assert.deepEqual(s.reads[1], [20 + 4 * 24, 24]);
  await assert.rejects(c.readFrame(100), { code: "input" });
  await assert.rejects(c.seek(-1), { code: "input" });
  assert.equal(c.closed, false);
  await c.seek(100);
  assert.equal((await c.read()).done, true);
  await c.close();
});
test("owned source snapshots and every returned raw/header frame remain independent of successors and caller Buffers", async () => {
  const input = Buffer.from(fixture()),
    c = await openClariusRaw(input);
  input.fill(0);
  const a = await c.read();
  a.frame.raw.fill(9);
  a.frame.rawHeader.fill(8);
  c.api.headerBytes().fill(7);
  const b = await c.read();
  assert.equal(b.frame.samples[0], 100);
  assert.equal(b.frame.rawHeader[0], 2);
  await c.seek(0);
  assert.equal((await c.read()).frame.samples[0], 0);
  await c.close();
});
test("zero-frame and zero-axis files remain finite explicit native layouts", async () => {
  const c = await openClariusRaw(fixture({ frames: 0 }));
  assert.equal((await c.read()).frame, null);
  assert.equal((await c.read()).done, true);
  await c.close();
  const z = await openClariusRaw(
    fixture({ frames: 1, lines: 0, samples: 100, width: 4 }),
    { kind: "iq" },
  );
  const r = await z.read();
  assert.equal(r.frame.samples.length, 0);
  assert.deepEqual(r.frame.shape, [0, 100, 2]);
  await z.close();
});
test("declared file length,unknown sample widths,hint mismatches and truncated frames reject without partial success", async () => {
  const raw = fixture();
  for (const b of [raw.slice(0, -1), new Uint8Array([...raw, 0])])
    await assert.rejects(openClariusRaw(b));
  const bad = fixture();
  new DataView(bad.buffer).setUint32(16, 3, true);
  await assert.rejects(openClariusRaw(bad), { code: "unsupported" });
  await assert.rejects(openClariusRaw(raw, { kind: "iq" }), { code: "format" });
  const s = source(raw),
    read = s.read;
  s.read = async (...a) => {
    const b = await read(...a);
    return a[0] === 0 ? b : b.slice(0, -1);
  };
  const c = await openClariusRaw(s);
  await assert.rejects(c.read(), { code: "truncated" });
  assert.equal(c.closed, true);
});
test("BigInt layout arithmetic and file/frame/count limits reject before any oversized allocation/read", async () => {
  let reads = 0;
  const huge = {
    size: 1024 ** 4 + 1,
    async read() {
      reads++;
      return new Uint8Array();
    },
  };
  await assert.rejects(openClariusRaw(huge), { code: "capacity" });
  assert.equal(reads, 0);
  const b = new Uint8Array(20),
    d = new DataView(b.buffer);
  [2, 0xffffffff, 0xffffffff, 0xffffffff, 4].forEach((n, i) =>
    d.setUint32(i * 4, n, true),
  );
  const s = source(b);
  await assert.rejects(openClariusRaw(s, { maxFrames: 0xffffffff }), {
    code: "capacity",
  });
  assert.deepEqual(s.reads, [[0, 20]]);
  await assert.rejects(openClariusRaw(fixture(), { maxFrames: 2 }), {
    code: "capacity",
  });
  await assert.rejects(openClariusRaw(fixture(), { maxFrameBytes: 1 }), {
    code: "capacity",
  });
  for (const options of [
    { maxFileBytes: 0 },
    { maxFrameBytes: 268435457 },
    { maxFrames: null },
    { kind: "guess" },
    { onFrame: () => {} },
    {
      get timeoutMs() {
        throw Error("getter executed");
      },
    },
  ])
    assert.throws(() => openClariusRaw(fixture(), options));
});
test("busy read is rejected without closing or disturbing the first reader", async () => {
  const s = source(fixture()),
    read = s.read;
  let deliver;
  s.read = (o, n, signal) =>
    o === 0
      ? read(o, n, signal)
      : new Promise((resolve) => (deliver = () => resolve(read(o, n, signal))));
  const c = await openClariusRaw(s),
    first = c.read();
  await new Promise((r) => setTimeout(r, 0));
  await assert.rejects(c.read(), { code: "busy" });
  assert.equal(c.closed, false);
  deliver();
  assert.equal((await first).frame.index, 0);
  await c.close();
});
test("abort cancels caller wait and prevents late source completion from advancing playback", async () => {
  const s = source(fixture()),
    read = s.read,
    controller = new AbortController();
  let deliver;
  s.read = (o, n, signal) =>
    o === 0
      ? read(o, n, signal)
      : new Promise(
          (resolve) => (deliver = () => resolve(fixture().slice(o, o + n))),
        );
  const c = await openClariusRaw(s, {
      signal: controller.signal,
      closeTimeoutMs: 5,
    }),
    pending = c.read();
  await new Promise((r) => setTimeout(r, 0));
  controller.abort();
  await assert.rejects(pending, { code: "aborted" });
  assert.equal(c.stats().nextFrame, 0);
  deliver();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(c.stats().framesRead, 0);
  assert.equal(c.closed, true);
});
test("whole-read deadlines and unconfirmed close receipts stay visible without automatic source shutdown", async () => {
  const s = source(fixture()),
    read = s.read;
  s.read = (o, n, signal) =>
    o === 0 ? read(o, n, signal) : new Promise(() => {});
  const c = await openClariusRaw(s, { timeoutMs: 5, closeTimeoutMs: 5 });
  await assert.rejects(c.read(), { code: "deadline" });
  assert.equal((await c.close()).forced, true);
  assert.equal(c.api.lastCloseResult.forced, true);
});
test("common imaging/profile getters preserve full native frames;empty streams terminate and host cleanup runs once", async () => {
  let closes = 0;
  const def = clariusRawDevice({
      kind: "iq",
      open: () => ({
        input: fixture({ width: 4 }),
        close: () => {
          closes++;
          return { forced: false };
        },
      }),
    }),
    d = createHealthApi({ scan: def }).device("scan");
  await d.start({});
  const p = await d.getProfile();
  assert.equal(p.data.profile.sampleSizeInBytes, 4);
  const r = await d.getImaging();
  assert.equal(r.status, "ok");
  assert.ok(r.data.imaging.samples instanceof Int16Array);
  assert.equal(r.raw.frame, r.data.imaging);
  assert.equal(d.api.connection().stats().nextFrame, 1);
  await d.disconnect();
  assert.equal(closes, 1);
  assert.equal(def.getPpg, undefined);
  const e = createHealthApi({
    scan: clariusRawDevice({ open: () => ({ input: fixture({ frames: 0 }) }) }),
  }).device("scan");
  await e.start({});
  let n = 0;
  for await (const ignored of e.stream("imaging")) {
    assert.equal(ignored.data.imaging, null);
    n++;
  }
  assert.equal(n, 1);
  await e.disconnect();
});
test("late owned setup is closed exactly once after timeout;forced host receipts are not disguised", async () => {
  let deliver,
    closes = 0;
  const def = clariusRawDevice({
      timeoutMs: 5,
      closeTimeoutMs: 5,
      open: () => new Promise((r) => (deliver = r)),
    }),
    d = createHealthApi({ scan: def }).device("scan"),
    start = d.start({});
  await assert.rejects(start);
  deliver({ input: fixture(), close: () => closes++ });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(closes, 1);
  const f = createHealthApi({
    scan: clariusRawDevice({
      open: () => ({ input: fixture(), close: () => ({ forced: true }) }),
    }),
  }).device("scan");
  await f.start({});
  await f.disconnect();
  assert.equal(f.api.lastCloseResult.forced, true);
});
test("32769 demanded frames cross the native reference window with constant16-byte range reads and zero cached frames", async () => {
  const frames = 32769,
    s = {
      size: 20 + frames * 16,
      async read(offset, length) {
        if (offset === 0)
          return fixture({ frames: 0, lines: 1, samples: 4 }).map((b, i) =>
            i >= 4 && i < 8 ? (frames >>> ((i - 4) * 8)) & 255 : b,
          );
        assert.equal(length, 16);
        const b = new Uint8Array(16),
          d = new DataView(b.buffer),
          index = (offset - 20) / 16;
        d.setBigUint64(0, BigInt(index), true);
        d.setInt16(8, index & 32767, true);
        return b;
      },
    },
    c = await openClariusRaw(s);
  for (let i = 0; i < frames; i++) {
    const r = await c.read();
    assert.equal(r.frame.index, i);
    assert.equal(r.frame.timestampNs, BigInt(i));
  }
  assert.equal(c.stats().framesRead, frames);
  assert.equal(c.stats().cachedFrames, 0);
  await c.close();
  assert.equal(c.stats().payloadBytesRead, frames * 8);
});
