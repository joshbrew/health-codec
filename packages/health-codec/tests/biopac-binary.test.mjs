import test from "node:test";
import assert from "node:assert/strict";
import {
  createBiopacTcpDecoder,
  decodeBiopacDatagram,
  validateBiopacBinaryLayout,
  biopacStreamDevice,
} from "../dist/local/biopac.js";
import { createHealthApi } from "../dist/api/index.js";
import { layout, frames, datagram, source } from "./fixtures/biopac-binary.mjs";
const code = (expected) => (e) => e.code === expected;
const collect = (parts, config = layout(), options = { startIndex: 0 }) => {
  const d = createBiopacTcpDecoder(config, options),
    out = [];
  for (const b of parts)
    assert.equal(
      d.feed(b, (s) => {
        out.push(s);
      }),
      b.length,
    );
  d.finish();
  return out;
};
const channel = (segments, i) =>
  segments.flatMap((s) => [...s.channels[i].values]);
test("mixed native formats,dividers,source order,unscaled shorts and nonfinite IEEE values survive", () => {
  const raw = frames(),
    s = collect([raw])[0];
  assert.deepEqual([...s.frameIndices], [0, 1, 2, 3, 4]);
  assert(s.channels[0].values instanceof Int16Array);
  assert(s.channels[1].values instanceof Float32Array);
  assert(s.channels[2].values instanceof Float64Array);
  assert.deepEqual([...s.channels[0].values], [100, 101, 102, 103, 104]);
  assert.deepEqual([...s.channels[1].values], [0, 1, 2]);
  assert.deepEqual([...s.channels[1].indices], [0, 2, 4]);
  assert.equal(s.channels[1].sampleRateHz, 500);
  assert.equal(s.channels[0].config.scaling.scale, 0.25);
  assert(Object.is(s.channels[2].values[0], -0));
  assert.equal(s.channels[2].values[1], Infinity);
  assert.deepEqual(s.raw, raw);
  raw.fill(0);
  assert.equal(s.raw[0], 100);
});
test("every TCP split boundary and byte-at-a-time delivery preserve exact frames", () => {
  const b = frames();
  for (let split = 0; split <= b.length; split++) {
    const s = collect([b.subarray(0, split), b.subarray(split)]);
    assert.deepEqual(channel(s, 0), [100, 101, 102, 103, 104]);
    assert.deepEqual(channel(s, 1), [0, 1, 2]);
  }
  const s = collect([...b].map((v) => new Uint8Array([v])));
  assert.deepEqual(channel(s, 0), [100, 101, 102, 103, 104]);
});
test("all six endian/type combinations decode native bits and retain raw bytes", () => {
  for (const type of ["short", "float", "double"])
    for (const endian of ["little", "big"]) {
      const n = type === "short" ? 2 : type === "float" ? 4 : 8,
        b = new Uint8Array(n),
        v = new DataView(b.buffer),
        little = endian === "little";
      if (type === "short") v.setInt16(0, -32768, little);
      else if (type === "float") v.setFloat32(0, -1.25, little);
      else v.setFloat64(0, -1.25, little);
      const s = collect([b], {
        sampleRateHz: 50,
        indexBasis: "connection-samples",
        channels: [
          {
            channel: { type: "analog", index: 0 },
            format: { type, endian },
            divider: 1,
          },
        ],
      })[0];
      assert.equal(s.channels[0].values[0], type === "short" ? -32768 : -1.25);
      assert.deepEqual(s.raw, b);
    }
});
test("bounded segments and yielding return exact consumed offset without retaining suffix", () => {
  const b = frames(),
    d = createBiopacTcpDecoder(layout(), {
      startIndex: 0,
      maxFramesPerSegment: 2,
    });
  let first;
  const used = d.feed(b, (s) => {
    first = s;
    return false;
  });
  assert.equal(used, 24);
  assert.deepEqual([...first.frameIndices], [0, 1]);
  const rest = [];
  assert.equal(
    d.feed(b.subarray(used), (s) => {
      rest.push(s);
    }),
    b.length - used,
  );
  d.finish();
  assert.deepEqual(channel(rest, 0), [102, 103, 104]);
});
test("incomplete final frame fails EOF;closed,reentrant and callback close paths remain bounded", () => {
  const d = createBiopacTcpDecoder(layout(), { startIndex: 0 });
  d.feed(frames().subarray(0, 1), () => {});
  assert.equal(d.stats().pendingBytes, 1);
  assert.throws(() => d.finish(), code("format"));
  assert.throws(() => d.feed(new Uint8Array(), () => {}), code("closed"));
  const e = createBiopacTcpDecoder(layout(), {
    startIndex: 0,
    maxFramesPerSegment: 1,
  });
  let calls = 0;
  const n = e.feed(frames(), () => {
    calls++;
    assert.throws(() => e.feed(new Uint8Array(), () => {}), code("busy"));
    e.close();
  });
  assert.equal(calls, 1);
  assert.equal(n, 14);
});
test("layouts are immutable and require explicit source order,index basis,formats and valid schedules", () => {
  const l = layout(),
    d = createBiopacTcpDecoder(l, { startIndex: 0 });
  l.channels[0].format.endian = "big";
  assert.equal(d.layout.channels[0].format.endian, "little");
  assert.throws(() => {
    d.layout.channels[0].divider = 2;
  }, TypeError);
  d.close();
  for (const mutate of [
    (l) => l.channels.push(l.channels[0]),
    (l) => (l.channels[0].divider = 0),
    (l) => (l.indexBasis = "utc"),
    (l) => (l.indexBasis = "connection-samples"),
    (l) => (l.channels[0].format.endian = "native"),
    (l) => (l.sampleRateHz = NaN),
    (l) => (l.channels[1].scaling = { scale: 1, offset: 0 }),
  ]) {
    const bad = layout();
    mutate(bad);
    assert.throws(() => validateBiopacBinaryLayout(bad), code("input"));
  }
  assert.throws(
    () => createBiopacTcpDecoder(layout(), { startIndex: -1 }),
    code("input"),
  );
});
test("empty base-frame schedules advance mathematically without manufacturing samples", () => {
  const l = {
    sampleRateHz: 1000,
    indexBasis: "base-frames",
    channels: [
      {
        channel: { type: "analog", index: 0 },
        format: { type: "short", endian: "little" },
        divider: 1000000000,
      },
    ],
  };
  const s = collect([new Uint8Array([1, 0, 2, 0])], l, { startIndex: 1 })[0];
  assert.deepEqual([...s.frameIndices], [1000000000, 2000000000]);
  assert.equal(s.nextIndex, 3000000000);
});
test("UDP consumes declared bytes only,keeps padding,detects gaps and preserves native indices", () => {
  const b = datagram(),
    p = decodeBiopacDatagram(b, layout(), { packetBytes: 64 });
  assert.equal(p.udp.startIndex, 0);
  assert.equal(p.udp.dataBytes, 24);
  assert.equal(p.udp.nextIndex, 2);
  assert.equal(p.raw.at(-1), 0xaa);
  assert.equal(p.continuity.kind, "first");
  assert.deepEqual(channel(p.segments, 0), [100, 101]);
  b.fill(0);
  assert.equal(p.raw.at(-1), 0xaa);
  const gap = decodeBiopacDatagram(datagram(4), layout(), {
    packetBytes: 64,
    expectedIndex: 2,
  });
  assert.equal(gap.continuity.kind, "forward-gap");
  assert.equal(gap.continuity.expectedIndex, 2);
  const backward = decodeBiopacDatagram(datagram(0), layout(), {
    packetBytes: 64,
    expectedIndex: 6,
  });
  assert.equal(backward.continuity.kind, "backward-duplicate-wrap-or-reset");
  const continuous = decodeBiopacDatagram(datagram(2), layout(), {
    packetBytes: 64,
    expectedIndex: 2,
  });
  assert.equal(continuous.continuity.kind, "contiguous");
});
test("UDP malformed size,length and partial frames fail;header endian is independent of sample endian", () => {
  for (const mutate of [
    (b) => b.subarray(1),
    (b) => {
      new DataView(b.buffer).setUint32(4, 65, false);
      return b;
    },
    (b) => {
      new DataView(b.buffer).setUint32(4, 23, false);
      return b;
    },
  ])
    assert.throws(
      () =>
        decodeBiopacDatagram(mutate(datagram()), layout(), { packetBytes: 64 }),
      code("format"),
    );
  const b = datagram(256, 1);
  const p = decodeBiopacDatagram(b, layout(), { packetBytes: 64 });
  assert.equal(p.udp.startIndex, 256);
  assert.equal(p.segments[0].channels[0].values[0], 356);
});
test("UDP zero-data packets preserve raw envelope and uint32 wrap remains ambiguous", () => {
  const b = datagram(0, 0),
    p = decodeBiopacDatagram(b, layout(), {
      packetBytes: 64,
      expectedIndex: 4294967296,
    });
  assert.equal(p.segments.length, 0);
  assert.equal(p.continuity.kind, "backward-duplicate-wrap-or-reset");
  assert.equal(p.udp.nextIndex, 0);
});
test("common waveform handles retain typed segments and raw packet with only mapped getters", async () => {
  const packet = decodeBiopacDatagram(datagram(), layout(), {
    packetBytes: 64,
  });
  let closed = false;
  const c = {
    get closed() {
      return closed;
    },
    async read() {
      return { source: source(), streamId: "single", packet };
    },
    close() {
      closed = true;
    },
  };
  const board = createHealthApi({
    b: biopacStreamDevice(
      { ppg: [{ type: "analog", index: 0 }] },
      { connect: () => c },
    ),
  }).device("b");
  await board.start({});
  const p = await board.getPpg();
  assert.equal(p.status, "ok");
  assert.equal(p.data.ppg.kind, "waveform");
  assert(p.data.ppg.segments[0].channels[0].values instanceof Int16Array);
  assert.equal(p.data.ppg.segments[0].channels.length, 1);
  assert.strictEqual(p.raw.packet, packet);
  assert.equal(p.raw.packet.segments[0].channels.length, 3);
  assert(!board.capabilities().read.includes("eeg"));
  await board.disconnect();
  assert(closed);
});
test("reused decoder workspace stays bounded and never aliases previously delivered arrays", () => {
  const d = createBiopacTcpDecoder(layout(), {
    startIndex: 0,
    maxFramesPerSegment: 4,
  });
  const size = d.stats().workspaceBytes;
  let first;
  for (let i = 0; i < 100; i++)
    d.feed(frames(i * 4, 4), (s) => {
      first ??= s;
    });
  assert.equal(d.stats().workspaceBytes, size);
  assert.deepEqual([...first.channels[0].values], [100, 101, 102, 103]);
  assert.equal(d.stats().frames, 400);
  d.finish();
  assert.equal(d.stats().workspaceBytes, 0);
});
