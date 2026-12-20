import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { checkmeCalendar } from "../checkme/calendar.js";
import type {
  ViatomS3RecordOptions,
  ViatomS3Recording,
  ViatomS3RecordMetadata,
  ViatomS3StoredSummary,
  ViatomS3StoredSamples,
} from "./recording-types.js";
export function sleepRecordingPolicy<P extends string>(
  o: ViatomS3RecordOptions<P>,
  profile: P,
): ViatomS3RecordOptions<P> & { maxBytes: number; maxSamples: number } {
  if (
    !o ||
    o.profile !== profile ||
    !["header80", "trailer88"].includes(o.layout)
  )
    throw new ViatomError("input");
  viatomBound(o.expectedVersion, 0, 255);
  viatomBound(o.expectedType, 0, 255);
  if (o.layout === "trailer88") {
    if (o.checksum !== "preserve") throw new ViatomError("input");
    viatomBound(o.expectedDeviceModel, 0, 65535);
    viatomBound(o.expectedChannelType, 0, 255);
    viatomBound(o.expectedChannelBytes, 0, 255);
  } else if (
    [
      "checksum",
      "expectedDeviceModel",
      "expectedChannelType",
      "expectedChannelBytes",
    ].some((k) => Object.hasOwn(o, k))
  )
    throw new ViatomError("input");
  return {
    ...o,
    maxBytes: viatomBound(
      o.maxBytes ?? 4194304,
      o.layout === "header80" ? 80 : 98,
      67108864,
    ),
    maxSamples: viatomBound(o.maxSamples ?? 1000000, 0, 8000000),
  };
}
export function s3RecordingPolicy(o: ViatomS3RecordOptions) {
  return sleepRecordingPolicy(o, "oxy-s3-stored-sdk139");
}
/** Selected S3 policy over the one shared native sleep-file reader. */
export function openViatomS3Recording(
  input: Uint8Array,
  options: ViatomS3RecordOptions,
): ViatomS3Recording {
  return openOxySleepRecording(input, options, {
    profile: "oxy-s3-stored-sdk139",
    model: "BBSM S3",
    sdkModelId: 199,
  });
}
/** Internal canonical doae.dofc format,shared S2/S3 policies without retagging another device's output. */
export function openOxySleepRecording<
  P extends string,
  N extends string,
  I extends number,
>(
  input: Uint8Array,
  options: ViatomS3RecordOptions<P>,
  policy: { profile: P; model: N; sdkModelId: I },
): ViatomS3Recording<P, N, I> {
  const p = sleepRecordingPolicy(options, policy.profile),
    modern = p.layout === "trailer88",
    start = modern ? 10 : 80,
    overhead = modern ? 98 : 80;
  if (!(input instanceof Uint8Array)) throw new ViatomError("input");
  if (input.length < overhead || (input.length - overhead) % 4)
    throw new ViatomError("format");
  if (input.length > p.maxBytes) throw new ViatomError("capacity");
  const samples = (input.length - overhead) / 4;
  if (samples > p.maxSamples) throw new ViatomError("capacity");
  let raw = viatomBytes(input, overhead, p.maxBytes),
    d = new DataView(raw.buffer);
  const u16 = (i: number) => d.getUint16(i, true),
    u32 = (i: number) => d.getUint32(i, true),
    tail = start + samples * 4;
  if (raw[0] !== p.expectedVersion || raw[1] !== p.expectedType)
    throw new ViatomError("format");
  // The SDK chooses by trailer magic and otherwise falls back. Explicit header80 selection must not accept that alternate layout.
  const hasTrailerMagic =
    raw.length > 84 && u32(raw.length - 84) === 0xda5a1248;
  if (modern !== hasTrailerMagic) throw new ViatomError("format");
  if (
    p.layout === "trailer88" &&
    (u16(8) !== p.expectedDeviceModel ||
      raw[tail + 17] !== p.expectedChannelType ||
      raw[tail + 18] !== p.expectedChannelBytes ||
      u32(tail + 12) !== samples)
  )
    throw new ViatomError("format");
  if (!modern && u32(9) !== raw.length) throw new ViatomError("format");
  const summary: ViatomS3StoredSummary = {
      asleepTimeRaw: u16(modern ? tail + 32 : 15),
      averageSpo2Raw: raw[modern ? tail + 34 : 17],
      minimumSpo2Raw: raw[modern ? tail + 35 : 18],
      drops3Raw: raw[modern ? tail + 36 : 19],
      drops4Raw: raw[modern ? tail + 37 : 20],
      asleepPercentRaw: raw[modern ? tail + 38 : 24],
      durationBelow90Raw: u16(modern ? tail + 39 : 21),
      dropsBelow90Raw: raw[modern ? tail + 41 : 23],
      oxygenScoreRaw: raw[modern ? tail + 42 : 25],
      stepsRaw: u32(modern ? tail + 43 : 26),
      averageHeartRateRaw: modern ? raw[tail + 47] : u16(30),
      startTimestampRaw: u32(modern ? tail + 48 : 40),
      endTimestampRaw: u32(modern ? tail + 52 : 44),
      awakeDurationRaw: u32(modern ? tail + 56 : 48),
      deepDurationRaw: u32(modern ? tail + 60 : 52),
      lightDurationRaw: u32(modern ? tail + 64 : 56),
      totalDurationRaw: u32(modern ? tail + 68 : 60),
      wakeCountRaw: raw[modern ? tail + 72 : 64],
      interpretation: "vendor-summary",
    },
    interval = modern ? raw[tail + 16] : null,
    metadata: ViatomS3RecordMetadata<P, N, I> = {
      profile: p.profile,
      model: policy.model,
      sdkModelId: policy.sdkModelId,
      layout: p.layout,
      version: raw[0],
      type: raw[1],
      bytes: raw.length,
      samples,
      rowBytes: 4,
      header: raw.slice(0, start),
      trailer: modern ? raw.slice(tail) : null,
      summary,
      calendar: modern ? null : checkmeCalendar(raw.subarray(2, 9)),
      sourceTimeRaw: modern ? u32(tail + 8) : null,
      clockBasis: "native-calendar-or-word-unresolved",
      sampleRateHz: null,
      durationRaw: modern ? samples * interval! : u16(13),
      declaredSizeRaw: modern ? u32(tail + 12) : u32(9),
      intervalRaw: interval,
      deviceModelRaw: modern ? u16(8) : null,
      channelTypeRaw: modern ? raw[tail + 17] : null,
      channelBytesRaw: modern ? raw[tail + 18] : null,
      checksumRaw: modern ? u32(tail) : null,
      magicRaw: modern ? u32(tail + 4) : null,
      integrity: "unverified",
    };
  let closed = false,
    position = 0;
  const check = () => {
    if (closed) throw new ViatomError("closed");
  };
  return {
    get closed() {
      return closed;
    },
    metadata() {
      check();
      return structuredClone(metadata);
    },
    bytes() {
      check();
      return raw.slice();
    },
    close() {
      if (closed) return;
      closed = true;
      raw = new Uint8Array();
      d = new DataView(raw.buffer);
    },
    readBlock(requested = 256) {
      check();
      const n = viatomBound(requested, 1, 4096),
        at = position,
        count = Math.min(n, samples - position);
      position += count;
      const bytes = raw.slice(start + at * 4, start + position * 4),
        spo2 = new Uint8Array(count),
        pulseRate = new Uint8Array(count),
        motionFlagsRaw = new Uint8Array(count),
        motionSdk = new Uint8Array(count),
        remindHeartRate = new Uint8Array(count),
        remindSpo2 = new Uint8Array(count),
        sleepFlagsRaw = new Uint8Array(count),
        quietRaw = new Uint8Array(count),
        sleepStatusRaw = new Uint8Array(count);
      for (let i = 0; i < count; i++) {
        spo2[i] = bytes[i * 4];
        pulseRate[i] = bytes[i * 4 + 1];
        const motion = bytes[i * 4 + 2],
          sleep = bytes[i * 4 + 3];
        motionFlagsRaw[i] = motion;
        motionSdk[i] = (motion & 63) * 2;
        remindHeartRate[i] = (motion >> 6) & 1;
        remindSpo2[i] = motion >> 7;
        sleepFlagsRaw[i] = sleep;
        quietRaw[i] = sleep & 15;
        sleepStatusRaw[i] = sleep >> 4;
      }
      const data: ViatomS3StoredSamples = {
        raw: bytes,
        startSample: at,
        spo2,
        pulseRate,
        motionFlagsRaw,
        motionSdk,
        remindHeartRate,
        remindSpo2,
        sleepFlagsRaw,
        quietRaw,
        sleepStatusRaw,
        clockBasis: "sample-index",
        validity: "not-specified",
      };
      return { start: at, count, done: position === samples, data };
    },
  };
}
