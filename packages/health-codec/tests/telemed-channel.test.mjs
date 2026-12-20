import test from "node:test";
import assert from "node:assert/strict";
import {
  openTelemedChannel as open,
  decodeTelemedChannelHeader as decode,
  telemedChannelDevice,
} from "../dist/files/telemed.js";
import { createHealthApi } from "../dist/api/index.js";
import { channelFile } from "./telemed-channel-fixture.mjs";
test("all12 native scalars,apertures,channels,pulse pairs and optional beam geometry retain exact values", () => {
  const f = channelFile(),
    h = decode(f.bytes.slice(0, f.headerBytes));
  assert.equal(h.format, "CH0001");
  assert.equal(h.frames, 2);
  assert.equal(h.headerBytes, f.headerBytes);
  assert.deepEqual(h.shape, [2, 3, 4]);
  assert.equal(h.native.SubFrameIndex, 1);
  assert.equal(h.native.sampling_period, 25);
  assert.deepEqual([...h.native.mask_of_active_channels], [0, 1, 0, 1]);
  assert.deepEqual(
    [...h.native.apertureRecords.slice(5, 10)],
    [1, -100, 200, -300, -1],
  );
  assert.deepEqual([...h.native.channelRecords.slice(8, 12)], [2, 20, -40, 60]);
  assert.equal(h.native.pulseIndices.length, 2 * 3 * 2 * 2 * 2);
  assert.deepEqual([...h.native.pulseIndices.slice(0, 4)], [0, 7, -1, 8]);
  assert.equal(h.native.Start_Depth, -3);
  assert.deepEqual([...h.native.beamRecords.slice(3, 6)], [-50, 60, -70]);
  assert.deepEqual(h.raw, f.bytes.slice(0, f.headerBytes));
  assert.ok(Object.isFrozen(h.native));
  const custom = channelFile({ flag: 0 }),
    c = decode(custom.bytes.slice(0, custom.headerBytes));
  assert.equal(c.native.flag, 0);
  assert.equal(c.native.Start_Depth, undefined);
  assert.equal(c.native.beamRecords, undefined);
});
test("signed16 sample storage and beam/channel/sample order match all65536 bit patterns", async () => {
  const f = channelFile({
      beams: 1,
      channels: 1,
      samples: 65536,
      frames: 1,
      value: (_f, _b, _c, s) => s - 32768,
    }),
    r = await open(new Blob([f.bytes]));
  const frame = (await r.read()).frame;
  assert.deepEqual(frame.shape, [1, 1, 65536]);
  for (let i = 0; i < 65536; i++) assert.equal(frame.samples[i], i - 32768);
  assert.equal(frame.samples.buffer, frame.raw.buffer);
  assert.equal(frame.unit, "native-digital-counts");
  assert.equal("timestamp" in frame, false);
  await r.close();
});
test("setup reads only metadata,one frame per demand,and exact EOF has no repeated source I/O", async () => {
  const f = channelFile(),
    reads = [],
    source = {
      size: f.bytes.length,
      read: async (o, n) => {
        reads.push([o, n]);
        return f.bytes.slice(o, o + n);
      },
      nativeTool: () => 9,
    };
  const c = await open(source);
  assert.deepEqual(reads, [
    [0, 54],
    [54, f.headerBytes - 54],
  ]);
  assert.equal(c.api.source().nativeTool(), 9);
  const a = await c.read();
  assert.equal(a.done, false);
  assert.equal(a.frame.samples[0], 0);
  const b = await c.read();
  assert.equal(b.done, true);
  assert.equal(b.frame.samples[0], 1000);
  assert.equal((await c.read()).frame, null);
  assert.equal((await c.read()).done, true);
  assert.equal(reads.length, 4);
  assert.equal(c.stats().cachedFrames, 0);
  await c.close();
});
test("native positional reads and seek preserve cursor and reject invalid indices without closing", async () => {
  const f = channelFile(),
    c = await open(f.bytes);
  assert.equal((await c.readFrame(1)).samples[0], 1000);
  assert.equal(c.stats().nextFrame, 0);
  await c.seek(1);
  assert.equal((await c.read()).frame.index, 1);
  await assert.rejects(c.readFrame(-1), { code: "input" });
  assert.equal(c.closed, false);
  await c.seek(0);
  assert.equal((await c.read()).frame.samples[0], 0);
  await c.seek(2);
  assert.equal((await c.read()).done, true);
  await c.close();
});
test("input arrays,supplied header/source buffers and per-frame payloads have separate ownership", async () => {
  const f = channelFile(),
    c = await open(f.bytes);
  f.bytes.fill(0);
  const frame = (await c.read()).frame;
  assert.equal(frame.samples[1], 1);
  const copy = c.api.headerBytes();
  copy.fill(0);
  assert.equal(c.api.headerBytes()[0], 67);
  const later = (await c.read()).frame;
  later.raw.fill(0);
  assert.equal(frame.samples[1], 1);
  await c.close();
  assert.equal(frame.samples[1], 1);
});
test("empty recordings and zero-sized native frames remain finite without invented payloads", async () => {
  for (const options of [
    { frames: 0 },
    { beams: 0, frames: 2 },
    { samples: 0, frames: 1 },
  ]) {
    const f = channelFile(options),
      c = await open(f.bytes);
    let count = 0;
    for (;;) {
      const r = await c.read();
      if (r.frame) {
        count++;
        assert.equal(r.frame.samples.length, 0);
      }
      if (r.done) break;
    }
    assert.equal(count, options.frames);
    await c.close();
  }
});
test("whole source size,count/frame length and bit/flag validation fail before frame allocation", async () => {
  const f = channelFile();
  await assert.rejects(open(f.bytes.slice(0, -1)), { code: "truncated" });
  await assert.rejects(open(new Uint8Array([...f.bytes, 1])), {
    code: "format",
  });
  for (const [word, value, code] of [
    [0, 2, "unsupported"],
    [5, 8, "unsupported"],
    [6, 47, "format"],
    [2, -1, "format"],
    [10, -1, "format"],
  ]) {
    const bytes = f.bytes.slice();
    new DataView(bytes.buffer).setInt32(6 + word * 4, value, true);
    await assert.rejects(open(bytes), { code });
  }
  const wrong = f.bytes.slice();
  wrong[0] = 82;
  await assert.rejects(open(wrong), { code: "unsupported" });
});
test("shape/header multiplication and configured resource bounds are checked with exact arithmetic", async () => {
  const f = channelFile();
  for (const opts of [
    { maxFileBytes: f.bytes.length - 1 },
    { maxFrameBytes: f.frameBytes - 1 },
    { maxHeaderBytes: f.headerBytes - 1 },
    { maxFrames: 1 },
  ])
    await assert.rejects(open(f.bytes, opts), { code: "capacity" });
  const huge = f.bytes.slice();
  const d = new DataView(huge.buffer);
  d.setInt32(6 + 8 * 4, 2147483647, true);
  d.setInt32(6 + 7 * 4, 2147483647, true);
  await assert.rejects(open(huge), { code: "capacity" });
  assert.throws(() => decode(f.bytes.slice(0, f.headerBytes - 1)), {
    code: "truncated",
  });
  assert.throws(() => decode(f.bytes.slice(0, f.headerBytes + 1)), {
    code: "format",
  });
});
test("short/shared source reads and source exceptions close the owned workflow safely", async () => {
  const f = channelFile();
  for (const read of [
    async () => new Uint8Array(1),
    async () => new Uint8Array(new SharedArrayBuffer(54)),
  ])
    await assert.rejects(open({ size: f.bytes.length, read }), {
      code: "truncated",
    });
  let calls = 0;
  const c = await open({
    size: f.bytes.length,
    read: async (o, n) => {
      if (calls++ >= 2) throw Error("private-file-name");
      return f.bytes.slice(o, o + n);
    },
  });
  await assert.rejects(
    c.read(),
    (e) => e.code === "source-error" && !e.message.includes("private"),
  );
  assert.equal(c.closed, true);
  await c.close();
});
test("busy reads do not close the first read or alter its cursor", async () => {
  const f = channelFile();
  let release;
  const c = await open({
    size: f.bytes.length,
    read: async (o, n) =>
      o >= f.headerBytes
        ? new Promise((r) => (release = () => r(f.bytes.slice(o, o + n))))
        : f.bytes.slice(o, o + n),
  });
  const pending = c.read();
  await assert.rejects(c.read(), { code: "busy" });
  assert.equal(c.closed, false);
  release();
  assert.equal((await pending).frame.index, 0);
  assert.equal(c.stats().nextFrame, 1);
  await c.close();
});
test("deadline/abort reject late source completions and leave no resumable cursor", async () => {
  for (const abort of [false, true]) {
    const f = channelFile(),
      life = new AbortController();
    let release;
    const c = await open(
      {
        size: f.bytes.length,
        read: async (o, n) =>
          o >= f.headerBytes
            ? new Promise((r) => (release = () => r(f.bytes.slice(o, o + n))))
            : f.bytes.slice(o, o + n),
      },
      { timeoutMs: 20, closeTimeoutMs: 5, signal: life.signal },
    );
    const pending = c.read();
    if (abort) life.abort();
    await assert.rejects(pending, (e) =>
      ["aborted", "closed", "deadline"].includes(e.code),
    );
    release();
    await new Promise((r) => setTimeout(r, 1));
    assert.equal(c.stats().nextFrame, 0);
    assert.equal(c.stats().framesRead, 0);
    assert.equal(c.closed, true);
    assert.equal((await c.close()).forced, true);
  }
});
test("owned late setup and stuck cleanup return explicit close receipts", async () => {
  const f = channelFile();
  let released = 0,
    resolve;
  const def = telemedChannelDevice({
      timeoutMs: 5,
      closeTimeoutMs: 5,
      open: () => new Promise((r) => (resolve = r)),
    }),
    controller = new AbortController(),
    pending = def.setup({}, { signal: controller.signal });
  const rejected = assert.rejects(pending, (e) => e.code === "deadline");
  await new Promise((r) => setTimeout(r, 20));
  resolve({
    input: f.bytes,
    close: () => {
      released++;
    },
  });
  await rejected;
  await new Promise((r) => setTimeout(r, 1));
  assert.equal(released, 1);
  const stuck = telemedChannelDevice({
      closeTimeoutMs: 5,
      open: () => ({ input: f.bytes, close: () => new Promise(() => {}) }),
    }),
    ctx = { signal: new AbortController().signal },
    ready = await stuck.setup({}, ctx);
  await stuck.disconnect({ ...ctx, session: ready.session });
  assert.equal(stuck.api.lastCloseResult.forced, true);
});
test("common getters/finite streams expose imaging/profile and retain concrete native source tools", async () => {
  const f = channelFile(),
    source = {
      size: f.bytes.length,
      read: async (o, n) => f.bytes.slice(o, o + n),
      extra: () => 7,
    };
  let closed = 0;
  const definition = telemedChannelDevice({
      open: ({ selected }) => {
        assert.equal(selected, "capture");
        return {
          input: source,
          close() {
            closed++;
          },
        };
      },
    }),
    d = createHealthApi({ probe: definition }).device("probe");
  await d.start({ selected: "capture" });
  assert.equal((await d.getProfile()).data.profile.native.SubFrameIndex, 1);
  assert.equal(d.api.connection().api.source().extra(), 7);
  const values = [];
  for await (const r of d.stream("imaging")) {
    assert.equal(r.status, "ok");
    values.push(r.data.imaging.samples[0]);
  }
  assert.deepEqual(values, [0, 1000]);
  assert.equal(d.api.connection().stats().cachedFrames, 0);
  await d.disconnect();
  assert.equal(closed, 1);
  assert.equal(definition.getHeartRate, undefined);
});
test("4097 demanded frames keep one constant file layout and no decoded history", async () => {
  const f = channelFile({
      beams: 1,
      channels: 1,
      samples: 1,
      frames: 4097,
      flag: 0,
      subframes: 0,
      subbeams: 0,
      value: (i) => i,
    }),
    c = await open(new Blob([f.bytes]));
  for (let i = 0; i < 4097; i++) {
    const r = await c.read();
    assert.equal(r.frame.samples[0], i);
    assert.equal(r.done, i === 4096);
  }
  assert.equal(c.stats().framesRead, 4097);
  assert.equal(c.stats().cachedFrames, 0);
  await c.close();
});
