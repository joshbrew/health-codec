import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import {
  createNeuroelectricsTcpDecoder as decoder,
  validateNeuroelectricsTcpLayout,
  encodeNeuroelectricsTcpMarker,
  openNeuroelectricsTcp,
  neuroelectricsTcpSourceDevice,
  neuroelectricsTcpEvents,
} from "../dist/local/neuroelectrics-tcp.js";
const layout = (markers = true, channels = 8) => ({
  eeg: Array.from({ length: channels }, (_, i) => ({ label: `C${i}` })),
  markers,
  sampleRateHz: 500,
});
const source = {
  targetUserId: "owner",
  connectionId: "conn1",
  deviceId: "amp1",
  transport: "tcp",
};
test("independent users and devices never share the TCP counted clock,including escaped and maximum-length identities", async () => {
  const identities = [
    source,
    { ...source, targetUserId: "another-owner" },
    { ...source, deviceId: "another-board" },
    { ...source, connectionId: "another-acquisition" },
    { ...source, targetUserId: 'owner/"conn1', connectionId: "amp1" },
    { ...source, targetUserId: "owner", connectionId: '"conn1/amp1' },
    {
      ...source,
      targetUserId: '"'.repeat(256),
      connectionId: "\\".repeat(256),
      deviceId: '"'.repeat(256),
    },
  ];
  const clocks = [];
  for (const selected of identities) {
    const p = port([bytes([[16777217, -2147483648]])]);
    const connection = await openNeuroelectricsTcp(layout(), {
      source: selected,
      openPort: () => p,
    });
    try {
      const reading = await connection.read();
      clocks.push(reading.clockId);
      const events = neuroelectricsTcpEvents(reading);
      assert.equal(events[0].clock.clockId, reading.clockId);
      assert.deepEqual(
        JSON.parse(reading.clockId.slice("neuroelectrics-tcp:".length)),
        [selected.targetUserId, selected.connectionId, selected.deviceId],
      );
      assert.equal(reading.sourceLoss, "not-observable");
      assert.equal(reading.packet.firstSample, 0);
    } finally {
      assert.equal((await connection.close()).forced, false);
    }
    assert.equal(p.closes, 1);
  }
  assert.equal(new Set(clocks).size, identities.length);
});
function bytes(rows, markers = true, channels = 8) {
  const b = new Uint8Array(rows.length * (channels + Number(markers)) * 4),
    v = new DataView(b.buffer);
  let at = 0;
  for (const [n, code] of rows) {
    for (let c = 0; c < channels; c++, at += 4) v.setInt32(at, n + c, false);
    if (markers) {
      v.setInt32(at, code, false);
      at += 4;
    }
  }
  return b;
}
function port(chunks = []) {
  let closed = false,
    resolveRead,
    rejectRead,
    reads = 0,
    closes = 0;
  const writes = [];
  return {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    get reads() {
      return reads;
    },
    get closes() {
      return closes;
    },
    writes,
    async read() {
      reads++;
      if (chunks.length) return { bytes: chunks.shift(), receivedTimeMs: 1234 };
      return new Promise((resolve, reject) => {
        resolveRead = resolve;
        rejectRead = reject;
      });
    },
    push(b) {
      resolveRead?.({ bytes: b, receivedTimeMs: 1235 });
    },
    async write(b) {
      writes.push(b.slice());
    },
    async close() {
      closed = true;
      closes++;
      rejectRead?.(new Error("closed"));
      return { forced: false };
    },
  };
}
test("documented C example and every int32 bit survive without float32 conversion or range clipping", () => {
  const d = decoder(layout(true, 3));
  let p;
  d.feed(
    new Uint8Array([
      0xf7, 0x8f, 0x99, 0x61, 0x80, 0, 0, 0, 0x7f, 0xff, 0xff, 0xff, 0xff, 0xff,
      0xff, 0xff,
    ]),
    (v) => (p = v),
  );
  assert.deepEqual(
    p.channels.map((c) => c.values[0]),
    [-141584031, -2147483648, 2147483647],
  );
  assert.equal(p.markers[0], -1);
  assert.equal(p.channels[0].unit, "nV");
  d.finish();
});
test("all byte boundaries preserve every frame and signed marker including repeated levels", () => {
  for (const marker of [false, true])
    for (let split = 1; split <= 73; split++) {
      const input = bytes(
          [
            [16777217, 2],
            [-99, 2],
            [0, -2147483648],
          ],
          marker,
        ),
        d = decoder(layout(marker), { batchSamples: 2 }),
        packets = [];
      for (let at = 0; at < input.length; at += split)
        d.feed(input.subarray(at, at + split), (p) => packets.push(p));
      assert.deepEqual(
        packets.flatMap((p) => [...p.channels[0].values]),
        [16777217, -99, 0],
      );
      assert.deepEqual(
        packets.flatMap((p) => [...(p.markers ?? [])]),
        marker ? [2, 2, -2147483648] : [],
      );
      assert.equal(d.stats().frames, 3);
      d.finish();
      assert.equal(d.stats().workspaceBytes, 0);
    }
});
test("decoder backpressure owns consumed bytes and retains no unconsumed input suffix", () => {
  const input = bytes([
      [1, 3],
      [2, 0],
      [3, -1],
    ]),
    d = decoder(layout(), { batchSamples: 2 }),
    packets = [];
  const consumed = d.feed(input, (p) => {
    packets.push(p);
    return false;
  });
  assert.equal(consumed, 72);
  assert.equal(d.stats().pendingBytes, 0);
  d.feed(input.subarray(consumed), (p) => packets.push(p));
  input.fill(0);
  assert.deepEqual([...packets[0].channels[0].values], [1, 2]);
  assert.equal(packets[1].firstSample, 2);
  packets[0].bytes.fill(0);
  assert.equal(packets[1].channels[0].values[0], 3);
  d.finish();
});
test("truncated native EOF fails and releases workspace without pretending acquisition stopped", () => {
  const d = decoder(layout());
  d.feed(new Uint8Array([1, 2, 3]), () => {});
  assert.equal(d.stats().pendingBytes, 3);
  assert.throws(
    () => d.finish(),
    (e) => e.code === "format",
  );
  assert.equal(d.stats().workspaceBytes, 0);
  assert.throws(
    () => d.feed(new Uint8Array(), () => {}),
    (e) => e.code === "closed",
  );
});
test("layout, typed-buffer and memory limits reject before decoding", () => {
  for (const config of [
    { ...layout(), markers: undefined },
    { ...layout(), sampleRateHz: NaN },
    { ...layout(), eeg: [] },
    { ...layout(), extra: 1 },
  ])
    assert.throws(() => decoder(config));
  assert.throws(
    () => decoder(layout(true, 256), { batchSamples: 4096 }),
    (e) => e.code === "capacity",
  );
  assert.throws(() =>
    decoder(layout()).feed(new Uint8Array(new SharedArrayBuffer(4)), () => {}),
  );
  let called = false;
  const hidden = { ...layout() };
  Object.defineProperty(hidden, "markers", {
    enumerable: true,
    get() {
      called = true;
    },
  });
  assert.throws(() => validateNeuroelectricsTcpLayout(hidden));
  assert.equal(called, false);
});
test("outbound marker bytes obey the documented nonzero range and uppercase tag", () => {
  for (const n of [-2147483647, -1, 1, 2147483647])
    assert.equal(
      new TextDecoder().decode(encodeNeuroelectricsTcpMarker(n)),
      `<TRIGGER>${n}</TRIGGER>`,
    );
  for (const n of [0, -2147483648, 2147483648, 1.5, NaN, "1"])
    assert.throws(() => encodeNeuroelectricsTcpMarker(n));
});
test("32-channel4096-frame resource case stays within one bounded owned block", () => {
  const input = bytes(
    Array.from({ length: 4096 }, (_, i) => [16777217 + i, i % 2 ? -7 : 0]),
    true,
    32,
  );
  const d = decoder(layout(true, 32), { batchSamples: 4096 });
  let count = 0,
    packet;
  d.feed(input, (p) => {
    count++;
    packet = p;
  });
  assert.equal(count, 1);
  assert.equal(packet.sampleCount, 4096);
  assert.equal(packet.channels[0].values[4095], 16781312);
  const decodedBytes = packet.channels.reduce(
    (sum, c) => sum + c.values.byteLength,
    packet.markers.byteLength,
  );
  assert.equal(decodedBytes, input.byteLength);
  assert.equal(packet.bytes.byteLength, 540672);
  assert.equal(d.stats().workspaceBytes, 540672);
  assert.ok(decodedBytes + packet.bytes.byteLength <= 4194304);
  d.finish();
  assert.equal(d.stats().workspaceBytes, 0);
});
test("readiness is passive and marker capability is absent unless explicitly granted", async () => {
  const p = port([bytes([[4, 7]])]);
  const c = await openNeuroelectricsTcp(layout(), {
    source,
    openPort: () => p,
  });
  assert.equal(p.reads, 0);
  assert.equal(p.writes.length, 0);
  assert.equal("writeMarker" in c, false);
  const r = await c.read();
  assert.equal(r.packet.channels[0].values[0], 4);
  assert.equal(r.receivedTimeMs, 1234);
  assert.equal(r.sourceLoss, "not-observable");
  assert.equal(r.clock, "connection-local-count-no-source-timestamp");
  const close = await c.close();
  assert.equal(close.nativeAcquisitionStopped, false);
  assert.equal(c.stats().workspaceBytes, 0);
});
test("explicit marker writes retain exact bytes and acknowledge only local transport", async () => {
  const p = port(),
    c = await openNeuroelectricsTcp(layout(), {
      source,
      markerWrites: true,
      openPort: () => p,
    });
  const receipt = await c.writeMarker(-5);
  assert.equal(new TextDecoder().decode(p.writes[0]), "<TRIGGER>-5</TRIGGER>");
  assert.equal(receipt.nicAcknowledged, false);
  assert.equal(receipt.transportWritten, true);
  receipt.bytes.fill(0);
  assert.notEqual(p.writes[0][0], 0);
  await c.close();
});
test("common EEG/events use one live cursor and share native owned rows", async () => {
  const p = port([
    bytes([
      [1, 5],
      [2, 5],
      [3, -1],
    ]),
  ]);
  const d = createHealthApi({
    board: neuroelectricsTcpSourceDevice(layout(), {
      connect: () =>
        openNeuroelectricsTcp(layout(), {
          source,
          openPort: () => p,
          batchSamples: 2,
        }),
    }),
  }).device("board");
  await d.start({});
  const r = await d.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.raw.packet.channels[0].values, r.data.eeg.channels[0].values);
  const events = neuroelectricsTcpEvents(r.raw);
  assert.deepEqual(
    events.map((e) => e.clock.index),
    [0, 1],
  );
  assert.deepEqual(
    events.map((e) => e.code.value),
    [5, 5],
  );
  const next = await d.getEvents();
  assert.equal(next.data.events[0].clock.index, 2);
  assert.equal(next.data.events[0].code.value, -1);
  assert.equal(p.reads, 1);
  await d.disconnect();
  assert.equal(p.closed, true);
});
test("mismatched configured layout closes only its owned canonical session", async () => {
  const p = port();
  const d = createHealthApi({
    board: neuroelectricsTcpSourceDevice(layout(false), {
      connect: () =>
        openNeuroelectricsTcp(layout(true), { source, openPort: () => p }),
    }),
  }).device("board");
  await assert.rejects(d.start({}));
  assert.equal(p.closed, true);
});
test("borrowed byte ports and fabricated source handles cannot cross the ownership fence", async () => {
  const p = port(),
    c = await openNeuroelectricsTcp(layout(), { source, openPort: () => p });
  await assert.rejects(
    openNeuroelectricsTcp(layout(), { source, openPort: () => p }),
    (e) => e.code === "ownership",
  );
  assert.equal(p.closed, false);
  const d = createHealthApi({
    board: neuroelectricsTcpSourceDevice(layout(), {
      connect: () => ({
        closed: false,
        layout: layout(),
        read: async () => null,
        close: async () => {
          throw Error("borrowed");
        },
      }),
    }),
  }).device("board");
  await assert.rejects(d.start({}));
  await c.close();
});
test("overlapping reads fail busy without closing the first consumer", async () => {
  const p = port(),
    c = await openNeuroelectricsTcp(layout(), { source, openPort: () => p });
  const first = c.read();
  await new Promise((resolve) => setTimeout(resolve, 5));
  await assert.rejects(c.read(), (e) => e.code === "busy");
  assert.equal(c.closed, false);
  p.push(bytes([[9, 0]]));
  assert.equal((await first).packet.channels[0].values[0], 9);
  await c.close();
});
test("active abort interrupts the owned read and preserves pending native frame bytes", async () => {
  const p = port([new Uint8Array([1, 2, 3])]),
    controller = new AbortController();
  const c = await openNeuroelectricsTcp(layout(), {
    source,
    openPort: () => p,
    signal: controller.signal,
  });
  const result = c.read();
  await new Promise((resolve) => setTimeout(resolve, 5));
  controller.abort();
  await assert.rejects(result, (e) => e.code === "aborted");
  const close = await c.close();
  assert.equal(close.partialBytes, 3);
  assert.equal(close.forced, false);
  assert.equal(p.closed, true);
});
test("missing outbound capability and pre-abort close or avoid only the owned transport", async () => {
  const p = port();
  p.write = undefined;
  await assert.rejects(
    openNeuroelectricsTcp(layout(), {
      source,
      markerWrites: true,
      openPort: () => p,
    }),
  );
  assert.equal(p.closed, true);
  let opened = false;
  await assert.rejects(
    openNeuroelectricsTcp(layout(), {
      source,
      signal: AbortSignal.abort(),
      openPort: () => {
        opened = true;
        return port();
      },
    }),
  );
  assert.equal(opened, false);
});
test("failed marker transport closes its owned source and idle abort releases decoder storage", async () => {
  const p = port();
  p.write = async () => {
    throw Error("private transport failure");
  };
  const c = await openNeuroelectricsTcp(layout(), {
    source,
    markerWrites: true,
    openPort: () => p,
  });
  await assert.rejects(
    c.writeMarker(1),
    (e) => e.code === "transport" && !e.message.includes("private"),
  );
  assert.equal(c.closed, true);
  assert.equal(c.stats().workspaceBytes, 0);
  const q = port(),
    controller = new AbortController(),
    idle = await openNeuroelectricsTcp(layout(), {
      source,
      openPort: () => q,
      signal: controller.signal,
    });
  controller.abort();
  await idle.close();
  assert.equal(idle.stats().workspaceBytes, 0);
  assert.equal(q.closed, true);
});
