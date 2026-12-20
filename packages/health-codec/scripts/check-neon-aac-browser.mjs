/** Development-only real AAC encoder/decoder oracle. No production backend dependency. */
import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
import { fileURLToPath } from "node:url";
async function proof() {
  const {
    parseNeonAacConfiguration,
    createNeonAacDepacketizer,
    createNeonAudioDecoder,
    decodeNeonRtp,
  } = await import("/core/local/neon.js");
  if (typeof AudioDecoder !== "function")
    throw Error("Host lacks optional WebCodecs audio");
  const reference = await (await fetch("/aac-media.json")).json();
  let config;
  for (const rate of typeof AudioEncoder === "function" ? [8000, 48000] : []) {
    const candidate = {
      codec: "mp4a.40.2",
      sampleRate: rate,
      numberOfChannels: 1,
      bitrate: rate === 8000 ? 32000 : 64000,
      aac: { format: "aac" },
    };
    if ((await AudioEncoder.isConfigSupported(candidate)).supported) {
      config = candidate;
      break;
    }
  }
  const chunks = [];
  let description, failure;
  const realBrowserEncoder = !!config;
  if (config) {
    const encoder = new AudioEncoder({
      output(chunk, metadata) {
        const bytes = new Uint8Array(chunk.byteLength);
        chunk.copyTo(bytes);
        chunks.push(bytes);
        if (metadata?.decoderConfig?.description)
          description = new Uint8Array(metadata.decoderConfig.description);
      },
      error(error) {
        failure = error;
      },
    });
    try {
      encoder.configure(config);
      for (let n = 0; n < 8; n++) {
        const samples = new Float32Array(1024);
        for (let i = 0; i < samples.length; i++)
          samples[i] =
            0.25 *
            Math.sin((2 * Math.PI * 440 * (n * 1024 + i)) / config.sampleRate);
        const data = new AudioData({
          format: "f32-planar",
          sampleRate: config.sampleRate,
          numberOfChannels: 1,
          numberOfFrames: 1024,
          timestamp: Math.floor((n * 1024 * 1e6) / config.sampleRate),
          data: samples,
        });
        try {
          encoder.encode(data);
        } finally {
          data.close();
        }
      }
      await encoder.flush();
      if (failure) throw failure;
    } finally {
      encoder.close();
    }
  } else {
    config = {
      sampleRate: reference.sampleRate,
      numberOfChannels: reference.channels,
    };
    description = Uint8Array.from(reference.description);
    chunks.push(...reference.frames.map((bytes) => Uint8Array.from(bytes)));
  }
  if (!description || chunks.length < 4)
    throw Error("AAC encoder omitted raw frames/ASC");
  const hex = [...description]
      .map((n) => n.toString(16).padStart(2, "0"))
      .join(""),
    source = {
      targetUserId: "browser-fixture",
      connectionId: "selected-audio",
      deviceId: "synthetic",
      transport: "synthetic-rtp",
    },
    descriptor = {
      sensor: "audio",
      encoding: "MPEG4-GENERIC",
      clockRate: config.sampleRate,
      channels: 1,
      payloadType: 97,
      fmtp:
        "streamtype=5;profile-level-id=15;mode=AAC-hbr;config=" +
        hex +
        ";sizeLength=13;indexLength=3;indexDeltaLength=3",
      sdp: "synthetic-browser-aac",
    },
    parsed = parseNeonAacConfiguration(descriptor),
    media = createNeonAacDepacketizer({ source, descriptor }),
    units = [],
    readings = [];
  if (parsed.frameSamples !== 1024) throw Error("Unexpected AAC frame size");
  let sequence = 65534,
    packets = 0,
    aggregated = 0,
    fragmented = 0,
    single = 0;
  function push(parts, sizes, timestamp, marker) {
    const payload = new Uint8Array(
        2 + sizes.length * 2 + parts.reduce((n, p) => n + p.length, 0),
      ),
      d = new DataView(payload.buffer);
    d.setUint16(0, sizes.length * 16);
    let offset = 2 + sizes.length * 2;
    sizes.forEach((n, i) => d.setUint16(2 + i * 2, n * 8));
    for (const part of parts) {
      payload.set(part, offset);
      offset += part.length;
    }
    const bytes = new Uint8Array(12 + payload.length),
      rtp = new DataView(bytes.buffer);
    bytes[0] = 128;
    bytes[1] = 97 | (marker ? 128 : 0);
    rtp.setUint16(2, sequence++ & 65535);
    rtp.setUint32(4, timestamp);
    rtp.setUint32(8, 42);
    bytes.set(payload, 12);
    packets++;
    const packet = decodeNeonRtp(bytes);
    const reading = {
      sensor: "audio",
      source,
      descriptor,
      packet,
      data: packet,
      receivedTimeMs: 123,
      timestampUnixNs: undefined,
      anchor: undefined,
      sequenceStatus: "first",
      missingSequenceNumbers: 0,
    };
    readings.push(reading);
    for (const event of media.push(reading)) {
      if (
        event.data.kind !== "access-units" ||
        event.data.timestampUnixNs !== undefined
      )
        throw Error("Unexpected discard or invented UTC");
      units.push(...event.data.units);
    }
  }
  try {
    const origin = 0xfffffc00;
    push(
      chunks.slice(0, 2),
      chunks.slice(0, 2).map((b) => b.length),
      origin,
      true,
    );
    aggregated++;
    for (let n = 2; n < chunks.length; n++) {
      const chunk = chunks[n],
        timestamp = (origin + n * 1024) >>> 0;
      if (n === 2) {
        for (let offset = 0; offset < chunk.length; offset += 7)
          push(
            [chunk.subarray(offset, offset + 7)],
            [chunk.length],
            timestamp,
            offset + 7 >= chunk.length,
          );
        fragmented++;
      } else {
        push([chunk], [chunk.length], timestamp, true);
        single++;
      }
    }
    if (media.finish().length) throw Error("Unfinished AAC fragments");
  } finally {
    media.close();
  }
  if (
    units.length !== chunks.length ||
    units.some(
      (u, i) =>
        u.bytes.length !== chunks[i].length ||
        u.bytes.some((v, j) => v !== chunks[i][j]),
    )
  )
    throw Error("AAC AU bytes changed");
  async function decode(frames) {
    const data = [];
    let error;
    const decoder = new AudioDecoder({
      output(frame) {
        data.push(frame);
      },
      error(e) {
        error = e;
      },
    });
    try {
      decoder.configure({
        codec: "mp4a.40.2",
        description,
        sampleRate: config.sampleRate,
        numberOfChannels: 1,
      });
      frames.forEach((bytes, i) =>
        decoder.decode(
          new EncodedAudioChunk({
            type: "key",
            timestamp: Math.floor((i * 1024 * 1e6) / config.sampleRate),
            data: bytes,
          }),
        ),
      );
      await decoder.flush();
      if (error) throw error;
      return data.map((frame) => {
        if (
          frame.sampleRate !== config.sampleRate ||
          frame.numberOfChannels !== 1
        )
          throw Error("Decoder changed the declared audio format");
        const samples = new Float32Array(frame.numberOfFrames);
        frame.copyTo(samples, { planeIndex: 0, format: "f32-planar" });
        if (samples.some((v) => !Number.isFinite(v)))
          throw Error("Nonfinite decoded audio");
        return { timestamp: frame.timestamp, samples };
      });
    } finally {
      for (const frame of data) frame.close();
      decoder.close();
    }
  }
  const original = await decode(chunks),
    reconstructed = await decode(units.map((u) => u.bytes));
  const streamed = [];
  const coordinator = createNeonAudioDecoder({
    source,
    descriptor,
    onResult(result) {
      if (result.data.kind !== "pcm")
        throw Error("Unexpected streaming discard");
      if (result.raw.encoded.some((e) => e.data.timestampUnixNs !== undefined))
        throw Error("Invented source UTC");
      if (
        result.raw.contributions.reduce((n, c) => n + c.frames, 0) !==
        result.data.frames
      )
        throw Error("Incomplete PCM provenance");
      streamed.push({
        timestamp: result.data.decoderTimestampUs,
        samples: result.data.planes[0],
      });
    },
  });
  try {
    for (const reading of readings) await coordinator.push(reading);
    await coordinator.finish();
  } finally {
    coordinator.close();
  }
  if (
    !original.length ||
    original.length !== reconstructed.length ||
    original.some(
      (f, i) =>
        f.timestamp !== reconstructed[i].timestamp ||
        f.samples.length !== reconstructed[i].samples.length ||
        new Uint32Array(f.samples.buffer).some(
          (v, j) => v !== new Uint32Array(reconstructed[i].samples.buffer)[j],
        ),
    )
  )
    throw Error("AAC decoded reference samples differ");
  if (
    original.length !== streamed.length ||
    original.some(
      (f, i) =>
        f.timestamp !== streamed[i].timestamp ||
        f.samples.length !== streamed[i].samples.length ||
        new Uint32Array(f.samples.buffer).some(
          (v, j) => v !== new Uint32Array(streamed[i].samples.buffer)[j],
        ),
    )
  )
    throw Error("Shipped streaming coordinator PCM differs");
  return {
    actualModuleWorker: true,
    realBrowserAacEncoder: realBrowserEncoder,
    independentPyavReference: !realBrowserEncoder,
    referencePyavVersion: realBrowserEncoder
      ? undefined
      : reference.pyavVersion,
    realBrowserAacDecoder: true,
    sampleRate: config.sampleRate,
    channels: 1,
    ascHex: hex,
    encodedAccessUnits: chunks.length,
    decodedFrames: reconstructed.length,
    decodedSamples: reconstructed.reduce((n, f) => n + f.samples.length, 0),
    rtpPackets: packets,
    packetization: { single, aggregated, fragmented },
    exactAccessUnitBytes: true,
    exactReferencePcm: true,
    shippedStreamingAudioHelper: true,
    streamingExactReferencePcm: true,
    streamingPendingUnitsAfterClose: coordinator.stats().pendingUnits,
    inferredSourceUtc: false,
    productionBackendsInstalled: 0,
  };
}
await runBrowserMediaProof({
  proof,
  resources: {
    "/aac-media.json": fileURLToPath(
      new URL("../tests/fixtures/neon/aac-media.json", import.meta.url),
    ),
  },
  title: "Synthetic Neon AAC proof",
  validate(result) {
    assert.equal(result.exactAccessUnitBytes, true);
    assert.equal(result.exactReferencePcm, true);
    assert.equal(result.shippedStreamingAudioHelper, true);
    assert.equal(result.streamingExactReferencePcm, true);
    assert.equal(result.streamingPendingUnitsAfterClose, 0);
  },
});
