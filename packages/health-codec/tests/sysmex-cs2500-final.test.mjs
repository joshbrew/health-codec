import { test } from "node:test";
import assert from "node:assert/strict";
import {
  connectSysmexCs2500,
  sysmexCs2500Results,
  parseSysmexCs2500Message,
} from "../dist/clinical/sysmex-cs2500.js";
import { sysmexCs2500Device } from "../dist/clinical/sysmex-cs2500.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  astmTextBytes,
  encodeAstmFrame,
  AstmError,
} from "../dist/clinical/astm.js";
import { AstmTestPort, tick } from "./fixtures/astm-port.mjs";
import {
  cs2500Source,
  cs2500Records,
  cs2500Frames,
} from "./fixtures/cs2500-feed.mjs";
const options = (p, more = {}) => ({
  source: cs2500Source,
  mode: "passive-tap",
  openPort: () => p,
  timeoutMs: 1000,
  closeTimeoutMs: 10,
  ...more,
});
const deferred = () => {
  let resolve;
  const promise = new Promise((r) => (resolve = r));
  return { promise, resolve };
};
function capture(records) {
  return Uint8Array.of(
    5,
    ...records.flatMap((r, i) => [
      ...encodeAstmFrame((i + 1) % 8, astmTextBytes(r + "\r"), "final", 63993),
    ]),
    4,
  );
}

test("8193 demand reports carry host event indices past65535 and frame sequence wraps without caching history", async () => {
  const total = 8193,
    perChunk = 31;
  let produced = 0,
    reads = 0,
    closed = false;
  const p = {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    async close() {
      closed = true;
      return { forced: false };
    },
    async read() {
      reads++;
      assert.ok(
        produced < total,
        "Unexpected read beyond demanded report window",
      );
      const frames = [];
      for (let j = 0; j < perChunk && produced < total; j++, produced++) {
        const records = [...cs2500Records];
        records[3] = records[3].replace(
          "----.-",
          String(produced).padStart(6, " "),
        );
        records.splice(
          4,
          0,
          records[3].replace("R|1|", "R|2|"),
          records[3].replace("R|1|", "R|3|"),
        );
        frames.push(capture(records));
      }
      const bytes = new Uint8Array(frames.reduce((n, b) => n + b.length, 0));
      let i = 0;
      for (const b of frames) {
        bytes.set(b, i);
        i += b.length;
      }
      return { bytes, receivedTimeMs: 1000 - reads };
    },
  };
  const c = await connectSysmexCs2500(
    options(p, {
      maxFrameTextBytes: 128,
      maxRecordBytes: 128,
      maxMessageBytes: 4096,
      maxMessageFrames: 16,
      maxNativeFrameBytes: 4096,
    }),
  );
  let lastIndex = -1,
    firstTime,
    lastTime;
  for (let i = 0; i < total; i++) {
    const b = await c.read(),
      r = sysmexCs2500Results(b.message);
    assert.equal(r.length, 3);
    assert.equal(r[0].native.value.raw, String(i).padStart(6, " "));
    assert.equal(b.frames.length, 9);
    assert.equal(b.frames[7].sequence, 0);
    assert.ok(b.wireEventIndex > lastIndex);
    lastIndex = b.wireEventIndex;
    firstTime ??= b.receivedTimeMs;
    lastTime = b.receivedTimeMs;
    assert.equal(c.stats().application.pendingRecords, 0);
    assert.equal(c.stats().application.capacityBytes, 128);
    assert.equal(c.stats().transport.wire.capacityBytes, 135);
  }
  assert.equal(reads, Math.ceil(total / perChunk));
  assert.ok(lastIndex > 65535);
  assert.equal(lastIndex, total * 11 - 2);
  assert.equal(c.stats().transport.wire.frames, total * 9);
  assert.ok(lastTime < firstTime);
  assert.equal(c.stats().application.messages, total);
  const receipt = await c.close();
  assert.equal(receipt.forced, false);
  assert.equal(receipt.partialBytes, 1);
  assert.equal(c.stats().application.capacityBytes, 0);
  assert.equal(c.stats().transport.wire.capacityBytes, 0);
});
test("a throwing native closed getter cannot hang or falsely confirm cleanup", async () => {
  let failed = false;
  const p = {
    ready: Promise.resolve(),
    get closed() {
      if (failed) throw Error("unavailable native state");
      return false;
    },
    read: () => new Promise(() => {}),
    async close() {
      failed = true;
      return { forced: false };
    },
  };
  const c = await connectSysmexCs2500(options(p)),
    r = await c.close();
  assert.equal(r.forced, true);
  assert.equal(r.portClosed, false);
  assert.equal(Object.isFrozen(r), true);
  assert.equal(await c.close(), r);
  assert.equal(c.stats().application.capacityBytes, 0);
});
test("a source acquired after expired setup stays quarantined after its late native close", async () => {
  const gate = deferred(),
    p = new AstmTestPort();
  let error;
  await assert.rejects(
    connectSysmexCs2500(
      options(p, { timeoutMs: 10, openPort: () => gate.promise }),
    ),
    (e) => {
      error = e;
      return e.code === "deadline";
    },
  );
  assert.equal(error.closeResult.forced, true);
  gate.resolve(p);
  await tick();
  await tick();
  assert.equal(p.closes, 1);
  assert.equal(error.closeResult.forced, true);
  p.closed = false; // Synthetic reopened object;forced ownership may not be silently recycled.
  await assert.rejects(
    connectSysmexCs2500(options(p)),
    (e) => e.code === "ownership",
  );
  assert.equal(p.closes, 1);
});
test("partial application close releases scratch buffers while preserving previously returned reports", async () => {
  const p = new AstmTestPort(Uint8Array.of(5, ...cs2500Frames[0])),
    life = new AbortController(),
    c = await connectSysmexCs2500(options(p, { signal: life.signal }));
  const read = c.read();
  await tick();
  life.abort();
  await assert.rejects(read, (e) => e.code === "aborted");
  const r = await c.close();
  assert.ok(r.applicationPartialBytes > 0);
  assert.equal(r.forced, false);
  assert.equal(c.stats().application.capacityBytes, 0);
  assert.equal(c.stats().transport.wire.capacityBytes, 0);
});
test("selected 63993-byte frame text boundary retains unknown source fields;overflow closes explicitly", async () => {
  const big = "M|" + "x".repeat(63990),
    records = [cs2500Records[0], big, "L|1|N"];
  assert.equal(big.length + 1, 63993);
  const p = new AstmTestPort(capture(records)),
    c = await connectSysmexCs2500(options(p, { maxChunkBytes: 131072 })),
    b = await c.read();
  assert.equal(b.message.records[1].kind, "unknown");
  assert.equal(b.message.records[1].record.raw.length, 63993);
  assert.equal(b.frames[1].raw.length, 64000);
  const kept = b.message.records[1].record.raw.slice();
  await c.close();
  assert.deepEqual(b.message.records[1].record.raw, kept);
  const overflow = encodeAstmFrame(
      1,
      astmTextBytes("M|" + "x".repeat(63991) + "\r"),
      "final",
      64000,
    ),
    q = new AstmTestPort(Uint8Array.of(5, ...overflow)),
    bad = await connectSysmexCs2500(options(q, { maxChunkBytes: 131072 }));
  await assert.rejects(
    bad.read(),
    (e) => e instanceof AstmError && e.code === "capacity",
  );
  assert.equal((await bad.close()).forced, false);
  assert.equal(bad.stats().transport.wire.capacityBytes, 0);
});
test("common startup exposes cancellation while retaining the pinned source and receiver settings", async () => {
  let opened = 0;
  const p = new AstmTestPort(),
    lab = createHealthApi({
      lab: sysmexCs2500Device(
        options(p, {
          openPort: () => {
            opened++;
            return p;
          },
        }),
      ),
    }).device("lab");
  await assert.rejects(lab.start({ signal: AbortSignal.abort() }), {
    name: "HealthStartError",
    code: "aborted",
  });
  assert.equal(opened, 0);
  const def = sysmexCs2500Device(options(p)),
    context = { signal: new AbortController().signal, source: {} };
  let getters = 0;
  await assert.rejects(
    def.setup(
      Object.defineProperty({}, "signal", {
        get() {
          getters++;
          return new AbortController().signal;
        },
      }),
      context,
    ),
    (e) => e.code === "input",
  );
  assert.equal(getters, 0);
  await assert.rejects(
    def.setup({ endpoint: "retarget" }, context),
    (e) => e.code === "ownership",
  );
  assert.equal(opened, 0);
});
test("selected source requires uppercase H/L and exact application boundaries without outside padding", () => {
  const text = cs2500Records.join("\r") + "\r";
  for (const s of [
    text.replace(/^H/, "h"),
    text.replace(/L\|1\|N\r$/, "l|1|N\r"),
    "\r" + text,
    text + "\r",
  ])
    assert.throws(
      () => parseSysmexCs2500Message(astmTextBytes(s)),
      (e) => e.code === "format",
    );
  assert.equal(
    parseSysmexCs2500Message(astmTextBytes(text)).profile,
    "sysmex-cs2500-us-3.01-e1394-97",
  );
});
