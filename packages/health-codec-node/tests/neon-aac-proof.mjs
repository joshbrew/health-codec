import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import {
  createNeonAacDepacketizer,
  createNeonAudioDecoder,
} from "health-codec/local/neon";
import { neonSimulator } from "./fixtures/neon-simulator.mjs";
/** Actual RTP/RTCP→worker→authenticated HTTP→AAC units;original encoded synthetic media,no optional runtime. */
export async function verifyNeonAac(media) {
  const hex = Buffer.from(media.description).toString("hex"),
    fmtp =
      "streamtype=5;profile-level-id=15;mode=AAC-hbr;config=" +
      hex +
      ";sizeLength=13;indexLength=3;indexDeltaLength=3",
    sdp =
      "v=0\r\ns=synthetic-audio\r\na=control:*\r\nm=audio 0 RTP/AVP 97\r\na=rtpmap:97 MPEG4-GENERIC/" +
      media.sampleRate +
      "/" +
      media.channels +
      "\r\na=fmtp:97 " +
      fmtp +
      "\r\na=control:trackID=1\r\n";
  function packet(parts, sizes, sequence, timestamp, marker) {
    const b = Buffer.alloc(
      14 + sizes.length * 2 + parts.reduce((n, a) => n + a.length, 0),
    );
    b[0] = 128;
    b[1] = 97 | (marker ? 128 : 0);
    b.writeUInt16BE(sequence, 2);
    b.writeUInt32BE(timestamp, 4);
    b.writeUInt32BE(42, 8);
    b.writeUInt16BE(sizes.length * 16, 12);
    sizes.forEach((n, i) => b.writeUInt16BE(n * 8, 14 + i * 2));
    let at = 14 + sizes.length * 2;
    for (const part of parts) {
      b.set(part, at);
      at += part.length;
    }
    return b;
  }
  const frame = media.frames[2],
    cut = Math.floor(frame.length / 2),
    packets = [
      packet(
        media.frames.slice(0, 2),
        media.frames.slice(0, 2).map((b) => b.length),
        65534,
        1000,
        true,
      ),
      packet([frame.slice(0, cut)], [frame.length], 65535, 3048, false),
      packet([frame.slice(cut)], [frame.length], 0, 3048, true),
    ],
    sim = await neonSimulator({
      sensorName: "audio",
      sdp,
      rtpPackets: packets,
    });
  let host, client, decoder;
  try {
    const moduleUrl = new URL("./neon-aac-server-fixture.mjs", import.meta.url);
    moduleUrl.searchParams.set("origin", sim.origin);
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["microphone"],
      allowedOrigins: [],
      sockets: false,
    });
    assert.equal(
      (
        await fetch(host.url, {
          method: "POST",
          body: encodeHealthWire({ operation: "describe" }),
        })
      ).status,
      401,
    );
    client = await connectHealthServer(host.url, { token: host.token });
    const mic = await client.start("microphone"),
      results = [];
    for await (const response of mic.stream("audio")) {
      assert.equal(response.status, "ok");
      for (const reading of response.data.audio.readings) {
        decoder ??= createNeonAacDepacketizer({
          source: reading.source,
          descriptor: reading.descriptor,
        });
        results.push(...decoder.push(reading));
      }
      if (
        results
          .filter((e) => e.data.kind === "access-units")
          .reduce((n, e) => n + e.data.units.length, 0) >= 3
      )
        break;
    }
    assert.equal(results.length, 2);
    assert.ok(results.every((e) => e.data.kind === "access-units"));
    assert.deepEqual(
      results.flatMap((e) => e.data.units.map((u) => [...u.bytes])),
      media.frames.slice(0, 3),
    );
    assert.deepEqual(
      results.flatMap((e) => e.raw.readings.map((r) => [...r.packet.raw])),
      packets.map((p) => [...p]),
    );
    assert.equal(results[0].data.configuration.sampleRate, 8000);
    assert.equal(results[0].data.units[1].offsetTicks, 1024);
    assert.equal(results[1].data.packetization, "fragmented");
    assert.ok(
      results.every(
        (e) =>
          typeof e.data.timestampUnixNs === "bigint" &&
          e.raw.source.targetUserId === "fixture-owner",
      ),
    );
    assert.equal(results[1].data.rtpTimestamp, 3048);
    // The installed helper must remain inert until submitted a complete AU,no host codec import/download.
    const pcm = createNeonAudioDecoder({
      source: results[0].raw.source,
      descriptor: results[0].raw.descriptor,
      onResult() {
        throw Error("Inert decoder emitted data");
      },
    });
    assert.equal(pcm.stats().decoderGenerations, 0);
    pcm.close();
    assert.equal(pcm.stats().pendingBytes, 0);
    assert.ok(sim.commands.some((c) => c.method === "TEARDOWN"));
    assert.deepEqual(decoder.finish(), []);
    return {
      actualRtspUdpRtcp: true,
      workerHttp: true,
      exactPackets: true,
      accessUnits: 3,
      optionalBackends: 0,
      streamingAudioDecoderInert: true,
    };
  } finally {
    decoder?.close();
    await client?.close();
    await host?.close();
    await sim.close();
  }
}
