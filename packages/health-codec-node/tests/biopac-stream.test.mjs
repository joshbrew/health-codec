import test from "node:test";
import assert from "node:assert/strict";
import { createConnection } from "node:net";
import { createSocket } from "node:dgram";
import { openBiopacReceiver, biopacDevice } from "../src/biopac.mjs";
import { createHealthApi } from "health-codec/api";
import {
  layout,
  frames,
  datagram,
  source,
} from "./fixtures/biopac-binary-source.mjs";
const options = (transport = "tcp", extra = {}) => ({
  transport,
  localAddress: "127.0.0.1",
  remoteAddress: "127.0.0.1",
  source: source(),
  streams: [
    {
      id: "main",
      port: 0,
      layout: layout(),
      ...(transport === "tcp" ? { startIndex: 0 } : { packetBytes: 64 }),
    },
  ],
  ...extra,
});
async function until(f) {
  const end = performance.now() + 3000;
  while (performance.now() < end) {
    const v = await f();
    if (v) return v;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw Error("Fixture deadline");
}
async function peer(c, index = 0) {
  const s = createConnection({
    host: "127.0.0.1",
    port: c.addresses[index].port,
  });
  s.on("error", () => {});
  await new Promise((r, j) => {
    s.once("connect", r);
    s.once("error", j);
  });
  return s;
}
async function udp() {
  const s = createSocket("udp4");
  await new Promise((r) => s.bind(0, "127.0.0.1", r));
  return s;
}
const send = (s, c, b) =>
  new Promise((r, j) =>
    s.send(b, c.addresses[0].port, "127.0.0.1", (e) => (e ? j(e) : r())),
  );
test(
  "actual reverse TCP drains while idle,transfers native arrays and closes after complete EOF",
  { timeout: 10000 },
  async () => {
    const c = await openBiopacReceiver(options());
    let s;
    try {
      s = await peer(c);
      s.end(frames());
      await until(async () => {
        const st = await c.inspect();
        return st.queuedPackets > 0 && st.endedStreams.length;
      });
      const r = await c.read();
      assert.equal(r.streamId, "main");
      assert(r.packet.segments[0].channels[0].values instanceof Int16Array);
      assert.equal(r.packet.continuity.sourceLoss, "not-observable");
      assert.deepEqual([...r.packet.segments[0].frameIndices], [0, 1, 2, 3, 4]);
      await assert.rejects(c.read(), (e) => e.code === "closed");
      assert(c.closed);
      assert.deepEqual(await c.close(), { forced: false });
    } finally {
      s?.destroy();
      await c.close();
    }
  },
);
test("TCP native partial EOF fails the owned session without emitting an invented final frame", async () => {
  const c = await openBiopacReceiver(options());
  let s;
  try {
    s = await peer(c);
    s.end(frames().subarray(0, 1));
    await until(() => c.closed);
    assert.equal(c.lastFailure.code, "format");
    await assert.rejects(c.read(), (e) => e.code === "format");
  } finally {
    s?.destroy();
    await c.close();
  }
});
test("bounded ring overflow fails closed even with no active reader", async () => {
  const c = await openBiopacReceiver(
    options("tcp", { maxBufferedPackets: 1, maxFramesPerSegment: 1 }),
  );
  let s;
  try {
    s = await peer(c);
    s.write(frames());
    await until(() => c.closed);
    assert.equal(c.lastFailure.code, "capacity");
    assert(c.stats().discardedPackets >= 2);
    await assert.rejects(c.read(), (e) => e.code === "capacity");
  } finally {
    s?.destroy();
    await c.close();
  }
});
test("actual UDP sender pin,padding,gaps,duplicates and high-watermark survive worker transfer", async () => {
  const sender = await udp(),
    wrong = await udp(),
    o = options("udp");
  o.streams[0].remotePort = sender.address().port;
  const c = await openBiopacReceiver(o);
  try {
    await send(wrong, c, datagram());
    await until(async () => (await c.inspect()).rejectedPeers === 1);
    for (const start of [0, 4, 0, 6]) await send(sender, c, datagram(start));
    await until(async () => (await c.inspect()).queuedPackets === 4);
    const records = [];
    for (let i = 0; i < 4; i++) records.push(await c.read());
    assert.deepEqual(
      records.map((r) => r.packet.continuity.kind),
      [
        "first",
        "forward-gap",
        "backward-duplicate-wrap-or-reset",
        "contiguous",
      ],
    );
    assert.equal(records[0].packet.raw.at(-1), 0xaa);
    assert(
      records[0].packet.segments[0].channels[0].values instanceof Int16Array,
    );
    assert.equal(await c.read(), null);
    assert(!c.closed);
  } finally {
    sender.close();
    wrong.close();
    await c.close();
  }
});
test("malformed pinned UDP fails closed;unselected sender packets cannot poison the decoder", async () => {
  const sender = await udp(),
    o = options("udp");
  o.streams[0].remotePort = sender.address().port;
  const c = await openBiopacReceiver(o);
  try {
    const b = datagram();
    new DataView(b.buffer).setUint32(4, 23, false);
    await send(sender, c, b);
    await until(() => c.closed);
    assert.equal(c.lastFailure.code, "format");
  } finally {
    sender.close();
    await c.close();
  }
});
test("independent multiple-connection ports retain separate stream IDs and sample clocks", async () => {
  const one = {
    sampleRateHz: 500,
    indexBasis: "connection-samples",
    channels: [
      {
        channel: { type: "analog", index: 0 },
        format: { type: "short", endian: "little" },
        divider: 1,
      },
    ],
  };
  const c = await openBiopacReceiver(
    options("tcp", {
      streams: [
        { id: "a", port: 0, layout: one, startIndex: 0 },
        {
          id: "b",
          port: 0,
          layout: { ...one, sampleRateHz: 250 },
          startIndex: 10,
        },
      ],
    }),
  );
  const sockets = [];
  try {
    for (let i = 0; i < 2; i++) {
      const s = await peer(c, i);
      sockets.push(s);
      s.end(new Uint8Array([1, 0]));
    }
    await until(async () => (await c.inspect()).endedStreams.length === 2);
    const rows = [await c.read(), await c.read()].sort((a, b) =>
      a.streamId.localeCompare(b.streamId),
    );
    assert.deepEqual(
      rows.map((r) => r.packet.segments[0].frameIndices[0]),
      [0, 10],
    );
    assert.deepEqual(
      rows.map((r) => r.packet.segments[0].channels[0].sampleRateHz),
      [500, 250],
    );
  } finally {
    for (const s of sockets) s.destroy();
    await c.close();
  }
});
test("concurrent native calls fail busy,abort closes the worker,and source leases release on exit", async () => {
  const signal = new AbortController(),
    c = await openBiopacReceiver(options("udp", { signal: signal.signal }));
  const p = c.inspect();
  await assert.rejects(c.read(), (e) => e.code === "busy");
  await p;
  await assert.rejects(
    openBiopacReceiver(options("udp")),
    (e) => e.code === "ownership",
  );
  signal.abort();
  await until(() => c.closed);
  assert.equal(c.lastFailure.code, "aborted");
  await c.close();
  const next = await openBiopacReceiver(options("udp"));
  await next.close();
});
test("trusted factory snapshots config and remote common setup cannot retarget the native receiver", async () => {
  const o = options(),
    d = biopacDevice({ ppg: [{ type: "analog", index: 0 }] }, o);
  o.streams[0].layout.channels[0].format.endian = "big";
  const b = createHealthApi({ b: d }).device("b");
  let s;
  try {
    await b.start({ remoteAddress: "malicious.invalid", transport: "udp" });
    s = await peer(b.api.connection());
    s.write(frames());
    const r = await b.getPpg();
    assert.equal(r.status, "ok");
    assert.equal(r.data.ppg.segments[0].channels[0].values[0], 100);
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
  } finally {
    s?.destroy();
    await b.disconnect();
  }
});
test("native byte budget fails closed before queueing an oversized waveform segment", async () => {
  const c = await openBiopacReceiver(
    options("tcp", { maxBufferedBytes: 4096, maxFramesPerSegment: 512 }),
  );
  let s;
  try {
    s = await peer(c);
    s.write(frames(0, 1000));
    await until(() => c.closed);
    assert.equal(c.lastFailure.code, "capacity");
    assert.equal(c.stats().queuedBytes, 0);
  } finally {
    s?.destroy();
    await c.close();
  }
});
test("a second TCP peer cannot replace the selected acquisition connection", async () => {
  const c = await openBiopacReceiver(options());
  let a, b;
  try {
    a = await peer(c);
    b = await peer(c);
    await until(async () => (await c.inspect()).rejectedPeers === 1);
    a.write(frames());
    const r = await until(() => c.read());
    assert.equal(r.packet.segments[0].channels[0].values[0], 100);
    assert(!c.closed);
  } finally {
    a?.destroy();
    b?.destroy();
    await c.close();
  }
});
test("invalid or pre-aborted native setup starts no receiver and leaves the source lease available", async () => {
  for (const change of [
    { signal: AbortSignal.abort() },
    { signal: { aborted: false } },
    { remoteAddress: "host.invalid" },
    { localAddress: "224.1.1.1" },
    { maxBufferedBytes: 0 },
    { transport: "serial" },
  ])
    await assert.rejects(openBiopacReceiver(options("udp", change)), (e) =>
      ["input", "aborted"].includes(e.code),
    );
  const c = await openBiopacReceiver(options("udp"));
  await c.close();
});
test("bind failures clean up their worker and do not release another receiver's selected source", async () => {
  const a = await openBiopacReceiver(options());
  try {
    const o = options("tcp", {
      source: { ...source(), connectionId: "other" },
    });
    o.streams[0].port = a.addresses[0].port;
    await assert.rejects(openBiopacReceiver(o), (e) => e.code === "transport");
    assert(!a.closed);
  } finally {
    await a.close();
  }
});
