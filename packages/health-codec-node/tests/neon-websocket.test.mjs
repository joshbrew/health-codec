import test from "node:test";
import assert from "node:assert/strict";
import {
  createNeonWebSocketStreamFactory,
  neonDevice,
  createNeonAacDepacketizer,
} from "health-codec/local/neon";
import { readFile } from "node:fs/promises";
import { createHealthApi } from "health-codec/api";
import {
  neonWebSocketSimulator,
  tunnelRtp,
  tunnelRtcp,
} from "./fixtures/neon-websocket-simulator.mjs";
const is = (code) => (e) => e.code === code;
const source = {
  targetUserId: "owner",
  deviceId: "synthetic-phone",
  connectionId: "ws-tunnel",
  transport: "websocket-rtsp",
};
test("actual binary WebSocket carries fragmented RTSP and nonconsecutive interleaved channels byte exactly", async () => {
  const sim = await neonWebSocketSimulator({ fragmentWebSocket: true });
  let port;
  try {
    port = await createNeonWebSocketStreamFactory({ host: "127.0.0.1" })(
      sim.sensor,
      new AbortController().signal,
    );
    assert.equal(port.descriptor.encoding, "com.pupillabs.gaze1");
    assert.deepEqual([...(await port.read()).bytes], [...tunnelRtcp()]);
    for (let i = 0; i < 3; i++) {
      const packet = await port.read();
      assert.equal(packet.kind, "rtp");
      assert.deepEqual([...packet.bytes], [...tunnelRtp(i)]);
    }
    assert.deepEqual(await port.close(), { forced: false });
    assert.equal(sim.commands.at(-1).method, "TEARDOWN");
    assert.equal(sim.upgrades[0].protocol, "binary");
    assert.equal(
      sim.commands[1].url,
      `rtsp://127.0.0.1:${sim.sensor.port}/?camera=gaze`,
    );
  } finally {
    await port?.close();
    await sim.close();
  }
});
test("actual source handles one-byte WebSocket messages and omitted echoed channels without changing native packets", async () => {
  const sim = await neonWebSocketSimulator({
    byteMessages: true,
    omitPair: true,
    channels: [0, 1],
  });
  let port;
  try {
    port = await createNeonWebSocketStreamFactory({ host: "127.0.0.1" })(
      sim.sensor,
      new AbortController().signal,
    );
    await port.read();
    assert.deepEqual([...(await port.read()).bytes], [...tunnelRtp()]);
    assert.equal((await port.close()).forced, false);
  } finally {
    await port?.close();
    await sim.close();
  }
});
test("existing typed common getters stream WebSocket gaze with exact native RTCP clocks and source ownership", async () => {
  const sim = await neonWebSocketSimulator({ mediaBeforeReply: true });
  let eye;
  try {
    const health = createHealthApi({
      eye: neonDevice(
        { gaze: "gaze" },
        {
          origin: sim.origin,
          expectedDeviceId: "synthetic-phone",
          source,
          connectionType: "WEBSOCKET",
          openStream: createNeonWebSocketStreamFactory({ host: "127.0.0.1" }),
          batchPackets: 1,
        },
      ),
    });
    eye = await health.start("eye", {});
    const results = [];
    for await (const r of eye.stream("gaze")) {
      assert.equal(r.status, "ok");
      results.push(r);
      if (results.length === 2) break;
    }
    assert.equal(results[0].data.gaze.readings[0].data.x, 320.25);
    assert.equal(
      results[0].raw.readings[0].timestampUnixNs,
      1791011200500000000n,
    );
    assert.equal(
      results[1].raw.readings[0].timestampUnixNs,
      1791011200505000000n,
    );
    assert.deepEqual(
      [...results[0].raw.readings[0].packet.raw],
      [...tunnelRtp()],
    );
    assert.equal(results[0].raw.source.targetUserId, "owner");
    await eye.disconnect();
    assert(sim.commands.some((c) => c.method === "TEARDOWN"));
  } finally {
    await eye?.disconnect();
    await sim.close();
  }
});
test("actual hostile CSeq/control host/transport/session and queue overflow fail without reconnect", async () => {
  for (const [options, code] of [
    [{ badCseq: true }, "format"],
    [{ base: "rtsp://127.0.0.2:8086/" }, "ownership"],
    [{ transport: "RTP/AVP;unicast;client_port=1-2" }, "unsupported"],
    [{ driftSession: true }, "ownership"],
    [{ packetCount: 150 }, "capacity"],
  ]) {
    const sim = await neonWebSocketSimulator(options);
    try {
      await assert.rejects(
        createNeonWebSocketStreamFactory({
          host: "127.0.0.1",
          closeTimeoutMs: 100,
        })(sim.sensor, new AbortController().signal),
        is(code),
      );
      assert.equal(sim.upgrades.length, 1);
    } finally {
      await sim.close();
    }
  }
});
test("actual abort wakes idle reads and missing TEARDOWN acknowledgement is forced", async () => {
  const sim = await neonWebSocketSimulator({
    noPackets: true,
    silent: "TEARDOWN",
  });
  let port;
  try {
    port = await createNeonWebSocketStreamFactory({
      host: "127.0.0.1",
      closeTimeoutMs: 40,
    })(sim.sensor, new AbortController().signal);
    const read = assert.rejects(port.read(), is("closed"));
    assert.equal((await port.close()).forced, true);
    await read;
  } finally {
    await port?.close();
    await sim.close();
  }
  const idle = await neonWebSocketSimulator({ noPackets: true }),
    cancel = new AbortController();
  let p;
  try {
    p = await createNeonWebSocketStreamFactory({ host: "127.0.0.1" })(
      idle.sensor,
      cancel.signal,
    );
    const wait = assert.rejects(p.read(), is("aborted"));
    cancel.abort();
    await wait;
    assert.equal((await p.close()).forced, true);
  } finally {
    await p?.close();
    await idle.close();
  }
});

test("actual session keepalive is bounded and stops after native socket close", async () => {
  const sim = await neonWebSocketSimulator({ noPackets: true });
  let p;
  try {
    p = await createNeonWebSocketStreamFactory({ host: "127.0.0.1" })(
      sim.sensor,
      new AbortController().signal,
    );
    await new Promise((r) => setTimeout(r, 560));
    assert(sim.commands.filter((c) => c.method === "OPTIONS").length >= 2);
    await p.close();
    const count = sim.commands.length;
    await new Promise((r) => setTimeout(r, 520));
    assert.equal(sim.commands.length, count);
  } finally {
    await p?.close();
    await sim.close();
  }
});
test("actual common stream preserves pre-anchor undefined UTC and then uses the correct native sender report", async () => {
  const sim = await neonWebSocketSimulator({ anchorAfterFirstPacket: true });
  let eye;
  try {
    eye = await createHealthApi({
      eye: neonDevice(
        { gaze: "gaze" },
        {
          origin: sim.origin,
          expectedDeviceId: "synthetic-phone",
          source,
          connectionType: "WEBSOCKET",
          openStream: createNeonWebSocketStreamFactory({ host: "127.0.0.1" }),
          batchPackets: 1,
        },
      ),
    }).start("eye", {});
    const readings = [];
    for await (const r of eye.stream("gaze")) {
      assert.equal(r.status, "ok");
      readings.push(...r.raw.readings);
      if (readings.length === 2) break;
    }
    assert.equal(readings[0].timestampUnixNs, undefined);
    assert.equal(readings[0].anchor, undefined);
    assert.equal(readings[1].timestampUnixNs, 1791011200505000000n);
  } finally {
    await eye?.disconnect();
    await sim.close();
  }
});
test("revoked authorization prevents publication of already queued native WebSocket media and closes only the owned source", async () => {
  const sim = await neonWebSocketSimulator();
  let eye,
    revoked = false;
  try {
    eye = await createHealthApi({
      eye: neonDevice(
        { gaze: "gaze" },
        {
          origin: sim.origin,
          expectedDeviceId: "synthetic-phone",
          source,
          authorize() {
            if (revoked) throw Error("revoked");
          },
          connectionType: "WEBSOCKET",
          openStream: createNeonWebSocketStreamFactory({ host: "127.0.0.1" }),
          batchPackets: 1,
        },
      ),
    }).start("eye", {});
    const stream = eye.stream("gaze")[Symbol.asyncIterator]();
    assert.equal((await stream.next()).value.status, "ok");
    revoked = true;
    const next = await stream.next();
    assert.equal(next.value.status, "source-error");
    assert.equal('data' in next.value,false);
    await stream.return();
    assert(sim.commands.some((c) => c.method === "TEARDOWN"));
  } finally {
    await eye?.disconnect();
    await sim.close();
  }
});
test("AAC source uses its own negotiated8kHz clock and original encoded units through the same WebSocket workflow", async () => {
  const media = JSON.parse(
      await readFile(
        new URL(
          "../../health-codec/tests/fixtures/neon/aac-media.json",
          import.meta.url,
        ),
        "utf8",
      ),
    ),
    asc = Buffer.from(media.description).toString("hex"),
    packets = media.frames.slice(0, 3).map((frame, i) => {
      const b = Buffer.alloc(16 + frame.length);
      b[0] = 128;
      b[1] = 225;
      b.writeUInt16BE(i, 2);
      b.writeUInt32BE(1000 + i * 1024, 4);
      b.writeUInt32BE(42, 8);
      b.writeUInt16BE(16, 12);
      b.writeUInt16BE(frame.length * 8, 14);
      b.set(frame, 16);
      return b;
    }),
    sim = await neonWebSocketSimulator({
      sensorName: "audio",
      rtpPackets: packets,
      sdp:
        "v=0\r\ns=original-aac\r\na=control:*\r\nm=audio 0 RTP/AVP 97\r\na=rtpmap:97 MPEG4-GENERIC/8000/1\r\na=fmtp:97 streamtype=5;profile-level-id=15;mode=AAC-hbr;config=" +
        asc +
        ";sizeLength=13;indexLength=3;indexDeltaLength=3\r\na=control:audio\r\n",
    });
  let mic, codec;
  try {
    mic = await createHealthApi({
      mic: neonDevice(
        { audio: "audio" },
        {
          origin: sim.origin,
          expectedDeviceId: "synthetic-phone",
          source,
          connectionType: "WEBSOCKET",
          openStream: createNeonWebSocketStreamFactory({ host: "127.0.0.1" }),
          batchPackets: 1,
        },
      ),
    }).start("mic", {});
    const outputs = [];
    for await (const r of mic.stream("audio")) {
      assert.equal(r.status, "ok");
      const first = r.raw.readings[0];
      codec ??= createNeonAacDepacketizer({
        source: first.source,
        descriptor: first.descriptor,
      });
      outputs.push(...codec.push(first));
      if (outputs.length === 3) break;
    }
    assert.deepEqual(
      outputs.map((o) => [...o.data.units[0].bytes]),
      media.frames.slice(0, 3),
    );
    assert.deepEqual(
      outputs.map((o) => o.data.timestampUnixNs),
      [1791011200500000000n, 1791011200628000000n, 1791011200756000000n],
    );
  } finally {
    codec?.close();
    await mic?.disconnect();
    await sim.close();
  }
});
test("encoded world video stays native through the same WebSocket handle without automatically loading a decoder", async () => {
  const packet = Buffer.alloc(14);
  packet[0] = 128;
  packet[1] = 224;
  packet.writeUInt32BE(1000, 4);
  packet.writeUInt32BE(42, 8);
  packet[12] = 0x65;
  packet[13] = 0x80;
  const sim = await neonWebSocketSimulator({
    sensorName: "world",
    rtpPackets: [packet],
    sdp: "v=0\r\ns=synthetic-header-only-video\r\na=control:*\r\nm=video 0 RTP/AVP 96\r\na=rtpmap:96 H264/90000\r\na=fmtp:96 packetization-mode=1\r\na=control:video\r\n",
  });
  let eye;
  try {
    eye = await createHealthApi({
      eye: neonDevice(
        { video: "world" },
        {
          origin: sim.origin,
          expectedDeviceId: "synthetic-phone",
          source,
          connectionType: "WEBSOCKET",
          openStream: createNeonWebSocketStreamFactory({ host: "127.0.0.1" }),
          batchPackets: 1,
        },
      ),
    }).start("eye", {});
    const r = await eye.getVideo();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.readings[0].descriptor.encoding, "H264");
    assert.deepEqual([...r.raw.readings[0].data.raw], [...packet]);
    assert.equal(r.raw.readings[0].timestampUnixNs, 1791011200500000000n);
  } finally {
    await eye?.disconnect();
    await sim.close();
  }
});
