import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import {
  createNeonH264Depacketizer,
  createNeonH264AccessUnitAssembler,
  createNeonVideoDecoder,
  neonH264AnnexB,
} from "health-codec/local/neon";
import { neonSimulator } from "./fixtures/neon-simulator.mjs";
/** Actual RTSP/UDP/RTCP→worker→authenticated HTTP→NAL reassembly;no optional media backend. */
export async function verifyNeonH264(fixture, pictures) {
  const vector = fixture.vectors[2],
    sdp =
      "v=0\r\ns=synthetic-h264\r\na=control:*\r\nm=video 0 RTP/AVP 96\r\na=rtpmap:96 H264/90000\r\na=fmtp:96 packetization-mode=1;profile-level-id=42001f\r\na=control:trackID=1\r\n";
  const startSequence =
    (new DataView(Uint8Array.from(vector.packets.at(-1)).buffer).getUint16(2) +
      1) &
    65535;
  const picturePackets = [
    pictures.sps,
    pictures.pps,
    pictures.idr,
    pictures.secondSlice,
    pictures.delta,
  ].map((nal, i) => {
    const bytes = Buffer.alloc(12 + nal.length);
    bytes[0] = 128;
    bytes[1] = 96;
    bytes.writeUInt16BE((startSequence + i) & 65535, 2);
    bytes.writeUInt32BE(i === 4 ? 6000 : 3000, 4);
    bytes.writeUInt32BE(42, 8);
    bytes.set(nal, 12);
    return bytes;
  });
  const sim = await neonSimulator({
    sensorName: "world",
    sdp,
    rtpPackets: [
      ...vector.packets.map((b) => Buffer.from(b)),
      ...picturePackets,
    ],
  });
  let host, client, decoder, assembler;
  try {
    const moduleUrl = new URL(
      "./neon-h264-server-fixture.mjs",
      import.meta.url,
    );
    moduleUrl.searchParams.set("origin", sim.origin);
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["eyes"],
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
    const eyes = await client.start("eyes");
    let coldDecoderChecked = false;
    let complete,
      accessUnit,
      startedPictures = false;
    for await (const response of eyes.stream("video")) {
      assert.equal(response.status, "ok");
      for (const reading of response.data.video.readings) {
        if (!coldDecoderChecked) {
          const cold = createNeonVideoDecoder({
            source: reading.source,
            descriptor: reading.descriptor,
            onResult: () => {
              throw Error("Inert codec delivered data");
            },
          });
          assert.equal(cold.stats().decoderGenerations, 0);
          assert.equal(cold.closed, false);
          cold.close();
          assert.equal(cold.closed, true);
          coldDecoderChecked = true;
        }
        decoder ??= createNeonH264Depacketizer({
          source: reading.source,
          descriptor: reading.descriptor,
        });
        for (const event of decoder.push(reading))
          if (event.data.kind === "nal-units" && !complete) complete = event;
        if (reading.packet.sequence === startSequence) startedPictures = true;
        if (startedPictures) {
          assembler ??= createNeonH264AccessUnitAssembler({
            source: reading.source,
            descriptor: reading.descriptor,
          });
          for (const event of assembler.push(reading))
            if (event.data.kind === "access-unit") accessUnit = event;
        }
      }
      if (complete && accessUnit) break;
    }
    assert.deepEqual([...complete.data.units[0].bytes], vector.nals[0]);
    assert.equal(complete.data.packetization, "fu-a");
    assert.equal(typeof complete.data.timestampUnixNs, "bigint");
    assert.equal(complete.raw.source.targetUserId, "fixture-owner");
    assert.deepEqual(
      complete.raw.readings.map((r) => [...r.packet.raw]),
      vector.packets,
    );
    assert.equal(
      neonH264AnnexB(complete.data.units).length,
      vector.nals[0].length + 4,
    );
    assert.ok(sim.commands.some((c) => c.method === "TEARDOWN"));
    assert.equal(decoder.stats().pendingPackets, 0);
    assert.equal(accessUnit.data.kind, "access-unit");
    assert.equal(accessUnit.data.boundary.kind, "next-picture");
    assert.equal(accessUnit.data.rtpTimestamp, 3000);
    assert.equal(typeof accessUnit.data.timestampUnixNs, "bigint");
    assert.equal(accessUnit.data.sequence.crop.width, 60);
    assert.equal(accessUnit.data.lastSlice.firstMacroblock, 4);
    assert.deepEqual(
      accessUnit.data.units.map((n) => [...n.bytes]),
      [pictures.sps, pictures.pps, pictures.idr, pictures.secondSlice],
    );
    assert.deepEqual(
      accessUnit.raw.readings.map((r) => [...r.packet.raw]),
      picturePackets.slice(0, 4).map((b) => [...b]),
    );
    assert.equal(accessUnit.raw.boundaryReadings.length, 1);
    assert.equal(coldDecoderChecked, true);
    return {
      actualRtspUdpRtcp: true,
      workerHttp: true,
      exactPackets: true,
      accessUnitBoundaries: true,
      optionalBackends: 0,
    };
  } finally {
    decoder?.close();
    assembler?.close();
    await client?.close();
    await host?.close();
    await sim.close();
  }
}
