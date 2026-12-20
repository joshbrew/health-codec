/** Optional development-only real H264 codec proof. Host supplies Playwright/browser;
 * production imports never load these tools or download a media backend.
 */
import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
async function proof() {
  const {
    createNeonH264Depacketizer,
    createNeonH264AccessUnitAssembler,
    createNeonVideoDecoder,
    neonH264AnnexB,
    decodeNeonRtp,
  } = await import("/core/local/neon.js");
  if (typeof VideoEncoder !== "function" || typeof VideoDecoder !== "function")
    throw Error("Host browser lacks optional WebCodecs video support");
  const codec = "avc1.42001f",
    width = 34,
    height = 30,
    chunks = [];
  const encoder = new VideoEncoder({
    output(chunk) {
      const bytes = new Uint8Array(chunk.byteLength);
      chunk.copyTo(bytes);
      chunks.push({ bytes, type: chunk.type, timestamp: chunk.timestamp });
    },
    error(error) {
      throw error;
    },
  });
  try {
    encoder.configure({
      codec,
      width,
      height,
      bitrate: 100000,
      framerate: 30,
      latencyMode: "realtime",
      hardwareAcceleration: "prefer-software",
      avc: { format: "annexb" },
    });
    for (let index = 0; index < 2; index++) {
      const rgba = new Uint8Array(width * height * 4);
      for (let i = 0; i < rgba.length; i += 4) {
        rgba[i] = (i / 4 + index * 30) % 256;
        rgba[i + 1] = (i / 16 + index * 40) % 256;
        rgba[i + 2] = 80 + index * 40;
        rgba[i + 3] = 255;
      }
      const frame = new VideoFrame(rgba, {
        format: "RGBA",
        codedWidth: width,
        codedHeight: height,
        timestamp: index * 33333,
      });
      try {
        encoder.encode(frame, { keyFrame: index === 0 });
      } finally {
        frame.close();
      }
    }
    await encoder.flush();
  } finally {
    encoder.close();
  }
  if (chunks.length !== 2) throw Error("Unexpected encoder frame count");
  function split(bytes) {
    const starts = [];
    for (let i = 0; i < bytes.length - 2; i++)
      if (bytes[i] === 0 && bytes[i + 1] === 0) {
        const n =
          bytes[i + 2] === 1
            ? 3
            : bytes[i + 2] === 0 && bytes[i + 3] === 1
              ? 4
              : 0;
        if (n) {
          starts.push({ at: i, body: i + n });
          i += n - 1;
        }
      }
    if (!starts.length || starts[0].at !== 0)
      throw Error("Encoder did not return AnnexB");
    return starts.map((start, i) =>
      bytes.slice(start.body, starts[i + 1]?.at ?? bytes.length),
    );
  }
  const source = {
      targetUserId: "browser-fixture",
      deviceId: "encoded-synthetic",
      connectionId: "selected-h264",
      transport: "synthetic-rtp",
    },
    descriptor = {
      sensor: "world",
      encoding: "H264",
      clockRate: 90000,
      payloadType: 96,
      fmtp: "packetization-mode=1;profile-level-id=42001f",
      sdp: "synthetic-browser-encoder",
    };
  const depacketizer = createNeonH264Depacketizer({ source, descriptor }),
    pictureAssembler = createNeonH264AccessUnitAssembler({
      source,
      descriptor,
    }),
    pictures = [],
    nativeReadings = [],
    assembled = [],
    packets = [];
  let sequence = 65534,
    single = 0,
    aggregated = 0,
    fragmented = 0;
  const push = (payload, timestamp, marker) => {
    const bytes = new Uint8Array(12 + payload.length),
      d = new DataView(bytes.buffer);
    bytes[0] = 128;
    bytes[1] = 96; // Deliberately omit every RTP marker;picture syntax must establish boundaries.
    d.setUint16(2, sequence++ & 65535);
    d.setUint32(4, timestamp);
    d.setUint32(8, 42);
    bytes.set(payload, 12);
    const packet = decodeNeonRtp(bytes);
    packets.push(bytes);
    const reading = {
      sensor: "world",
      source,
      descriptor,
      data: packet,
      packet,
      receivedTimeMs: 123,
      timestampUnixNs: undefined,
      anchor: undefined,
      sequenceStatus: "first",
      missingSequenceNumbers: 0,
    };
    nativeReadings.push(reading);
    for (const event of pictureAssembler.push(reading)) {
      if (event.data.kind !== "access-unit")
        throw Error("Unexpected picture discard");
      pictures.push(event);
    }
    return depacketizer.push(reading).flatMap((e) => {
      if (e.data.kind !== "nal-units")
        throw Error("Unexpected discard in exact encoder stream");
      if (e.data.timestampUnixNs !== undefined)
        throw Error("Invented source UTC");
      return e.data.units;
    });
  };
  try {
    for (let index = 0; index < chunks.length; index++) {
      const chunk = chunks[index],
        nals = split(chunk.bytes),
        units = [];
      for (let n = 0; n < nals.length; n++) {
        const nal = nals[n];
        if (
          (nal[0] & 31) === 7 &&
          n + 1 < nals.length &&
          (nals[n + 1][0] & 31) === 8
        ) {
          const other = nals[++n],
            payload = new Uint8Array(1 + 2 + nal.length + 2 + other.length);
          payload[0] = 0x78;
          const d = new DataView(payload.buffer);
          d.setUint16(1, nal.length);
          payload.set(nal, 3);
          d.setUint16(3 + nal.length, other.length);
          payload.set(other, 5 + nal.length);
          units.push(...push(payload, (index + 1) * 3000, false));
          aggregated++;
        } else if (nal.length > 16 && index === 0) {
          for (let offset = 1; offset < nal.length; offset += 8) {
            const end = Math.min(offset + 8, nal.length),
              part = nal.subarray(offset, end),
              payload = new Uint8Array(2 + part.length);
            payload[0] = (nal[0] & 224) | 28;
            payload[1] =
              (nal[0] & 31) |
              (offset === 1 ? 128 : 0) |
              (end === nal.length ? 64 : 0);
            payload.set(part, 2);
            units.push(
              ...push(
                payload,
                (index + 1) * 3000,
                n === nals.length - 1 && end === nal.length,
              ),
            );
          }
          fragmented++;
        } else {
          units.push(...push(nal, (index + 1) * 3000, n === nals.length - 1));
          single++;
        }
      }
      if (
        units.length !== nals.length ||
        units.some(
          (unit, i) =>
            unit.bytes.length !== nals[i].length ||
            unit.bytes.some((v, j) => v !== nals[i][j]),
        )
      )
        throw Error("Reassembly changed encoder NAL bytes");
      assembled.push({ ...chunk, bytes: neonH264AnnexB(units) });
    }
    // AUD is independent syntax evidence ending the second picture. A live stop alone cannot do that.
    push(Uint8Array.of(9, 16), 9000, false);
    const tail = pictureAssembler.finish();
    if (
      tail.length !== 1 ||
      tail[0].data.kind !== "discard" ||
      tail[0].data.reason !== "no-picture"
    )
      throw Error("Unexpected AUD-only tail");
    if (pictures.length !== chunks.length)
      throw Error("Inferred picture count differs");
    for (let i = 0; i < pictures.length; i++) {
      const picture = pictures[i];
      if (
        picture.data.timestampUnixNs !== undefined ||
        picture.data.sequence.crop.width !== width ||
        picture.data.sequence.crop.height !== height
      )
        throw Error("Picture shape/clock changed");
      const bytes = neonH264AnnexB(picture.data.units);
      if (
        bytes.length !== assembled[i].bytes.length ||
        bytes.some((v, j) => v !== assembled[i].bytes[j])
      )
        throw Error("Independent AU boundaries changed native NAL order");
    }
    if (depacketizer.finish().length) throw Error("Unfinished encoded NAL");
  } finally {
    pictureAssembler.close();
    depacketizer.close();
  }
  async function decode(input) {
    const outputs = [];
    let failure;
    const decoder = new VideoDecoder({
      output(frame) {
        outputs.push(frame);
      },
      error(error) {
        failure = error;
      },
    });
    try {
      decoder.configure({ codec, hardwareAcceleration: "prefer-software" });
      for (const chunk of input)
        decoder.decode(
          new EncodedVideoChunk({
            type: chunk.type,
            timestamp: chunk.timestamp,
            data: chunk.bytes,
          }),
        );
      await decoder.flush();
      if (failure) throw failure;
      const pixels = [];
      for (const frame of outputs) {
        if (
          frame.displayWidth !== width ||
          frame.displayHeight !== height ||
          frame.visibleRect?.width !== width ||
          frame.visibleRect?.height !== height
        )
          throw Error("Decoded visible image shape changed");
        const bytes = new Uint8Array(width * height * 4);
        await frame.copyTo(bytes, {
          format: "RGBA",
          rect: frame.visibleRect,
          layout: [{ offset: 0, stride: width * 4 }],
        });
        pixels.push({ timestamp: frame.timestamp, bytes });
      }
      return pixels;
    } finally {
      for (const frame of outputs) frame.close();
      decoder.close();
    }
  }
  const original = await decode(chunks),
    reconstructed = await decode(
      pictures.map((picture, i) => ({
        bytes: neonH264AnnexB(picture.data.units),
        type: picture.data.idr ? "key" : "delta",
        // Local decoder correlation timestamp only;never written into native source evidence.
        timestamp: chunks[i].timestamp,
      })),
    );
  if (
    original.length !== 2 ||
    reconstructed.length !== 2 ||
    reconstructed.some(
      (frame, i) =>
        frame.timestamp !== original[i].timestamp ||
        frame.bytes.some((v, j) => v !== original[i].bytes[j]),
    )
  )
    throw Error("Decoded reference frames differ");
  if (!single || !aggregated || !fragmented)
    throw Error(
      "Real codec proof did not exercise all three supported packetizations",
    );
  const decodedResults = [];
  const streaming = createNeonVideoDecoder({
    source,
    descriptor,
    hardwareAcceleration: "prefer-software",
    onResult: (result) => {
      decodedResults.push(result);
    },
  });
  try {
    for (const reading of nativeReadings) await streaming.push(reading);
    await streaming.finish();
    const frames = decodedResults.filter((r) => r.data.kind === "rgba");
    if (frames.length !== original.length)
      throw Error("Production decoder output count differs");
    for (let i = 0; i < frames.length; i++) {
      const frame = frames[i];
      if (
        frame.data.width !== width ||
        frame.data.height !== height ||
        frame.data.timestampUnixNs !== undefined ||
        frame.data.decoderTimestampUs !== original[i].timestamp ||
        frame.data.pixels.some((v, j) => v !== original[i].bytes[j])
      )
        throw Error(
          "Production streaming decoder changed pixels,source clock or RTP-relative timeline",
        );
      if (
        !frame.raw.readings.length ||
        frame.raw.accessUnit.kind !== "access-unit"
      )
        throw Error("Production decoder lost encoded provenance");
    }
    if (
      streaming.stats().pendingPictures ||
      streaming.stats().pendingBytes ||
      streaming.error
    )
      throw Error("Production decoder retained state");
  } finally {
    streaming.close();
  }
  return {
    actualModuleWorker: true,
    realBrowserH264Encoder: true,
    realBrowserH264Decoder: true,
    shippedStreamingDecoder: true,
    streamingDecodedFrames: streaming.stats().deliveredPictures,
    encodedChunks: chunks.length,
    decodedFrames: reconstructed.length,
    rtpPackets: packets.length,
    packetization: { single, stapA: aggregated, fragmentedNals: fragmented },
    exactNalBytes: true,
    exactDecodedPixels: true,
    inferredAccessUnitBoundaries: true,
    reliedOnRtpMarker: false,
    visibleSize: { width, height },
    spsCodedSize: {
      width: pictures[0].data.sequence.codedWidth,
      height: pictures[0].data.sequence.codedHeight,
    },
    inferredSourceUtc: false,
    productionBackendsInstalled: 0,
  };
}
await runBrowserMediaProof({
  proof,
  title: "Synthetic Neon H264 proof",
  validate(result) {
    assert.equal(result.exactNalBytes, true);
    assert.equal(result.exactDecodedPixels, true);
  },
});
