import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { createViatomDeltaDecoder } from "./delta.js";
import { viatomEcgGain } from "./gain.js";
import type { ViatomEcgCalibration, ViatomEcgWave } from "./types.js";

export type ViatomEcgRecordFamily = "er1" | "er2";
export interface ViatomEcgRecordOptions<F extends ViatomEcgRecordFamily = ViatomEcgRecordFamily> {
  readonly family: F;
  /** Explicit SDK1.3.9 structural profile;not inferred from a native filename or a USB marketing name. */
  readonly profile: "er1-er2-10-20-v1";
  /** Exact caller-reviewed version byte and native u32 LE trailer marker. No presumed default magic/version. */
  readonly expectedVersion: number;
  readonly expectedMagic: number;
  /** Required acknowledgement:the u16 data CRC is preserved,not verified because its algorithm/coverage are not established. */
  readonly checksum: "preserve";
  /** Native signed counts by default;calibrated output is separately tagged and opt-in. */
  readonly calibration?: ViatomEcgCalibration;
  /** Default4MiB,hard64MiB. Applied before copying input. */
  readonly maxBytes?: number;
  /** Default1,000,000,hard8,000,000 decoded samples. Checked in bounded preflight before exposing data. */
  readonly maxSamples?: number;
}
export interface ViatomEcgRecordHeader<F extends ViatomEcgRecordFamily = ViatomEcgRecordFamily> {
  readonly family: F;
  readonly profile: "er1-er2-10-20-v1";
  readonly fileVersion: number;
  /** Exact native u32 at trailer0;not recomputed from sample count or converted to a start time. */
  readonly recordingTimeSeconds: number;
  readonly dataCrc: number;
  readonly magic: number;
  readonly integrity: "unverified";
  readonly header: Uint8Array;
  readonly trailer: Uint8Array;
  readonly compressedBytes: number;
  readonly samples: number;
  /** Documented125Hz timebase;this file profile contains no established UTC start timestamp. */
  readonly sampleRateHz: 125;
  readonly clockBasis: "sample-index";
  readonly codec: "delta8-mask16-v1";
  readonly calibration: ViatomEcgCalibration;
}
export interface ViatomEcgRecordBlock<F extends ViatomEcgRecordFamily = ViatomEcgRecordFamily> {
  readonly family: F;
  readonly start: number;
  readonly count: number;
  readonly done: boolean;
  /** Offsets into the compressed waveform,excluding the10-byte file header. */
  readonly compressedOffset: number;
  readonly nextCompressedOffset: number;
  /** Native counts include -32768 and32767;only32767 is masked invalid. raw is this block's exact compressed bytes. */
  readonly wave: ViatomEcgWave;
}
export interface ViatomEcgRecording<F extends ViatomEcgRecordFamily = ViatomEcgRecordFamily> {
  readonly closed: boolean;
  /** Fresh copies of header/trailer. Reading metadata never advances the waveform. */
  metadata(): ViatomEcgRecordHeader<F>;
  /** Complete original file snapshot;no inferred header correction,CRC repair or filesystem write. */
  bytes(): Uint8Array;
  /** Sequential finite cursor,default256,max65536 samples. No seek/replay,history or sample deduplication. Repeated EOF returns a checked empty final block. */
  readBlock(count?: number): ViatomEcgRecordBlock<F>;
  close(): { readonly forced: false };
}

/** Explicit ER1/ER2 native recording envelope and bounded scalar delta reader.
 * One bounded preflight counts/validates the compressed stream;demand reads decode again without retaining full decoded history.
 * Original source counts are preserved;SDK display-side -32768 dropping/32767-to-zero substitution is intentionally absent.
 */
export function openViatomEcgRecording<const F extends ViatomEcgRecordFamily>(
  input: Uint8Array, options: ViatomEcgRecordOptions<F>,
): ViatomEcgRecording<F> {
  if (!options || !["er1", "er2"].includes(options.family) ||
      options.profile !== "er1-er2-10-20-v1" || options.checksum !== "preserve")
    throw new ViatomError("input");
  const o = { ...options },
    version = viatomBound(o.expectedVersion, 0, 255),
    magic = viatomBound(o.expectedMagic, 0, 0xffffffff),
    maxBytes = viatomBound(o.maxBytes ?? 4194304, 31, 67108864),
    maxSamples = viatomBound(o.maxSamples ?? 1000000, 1, 8000000),
    calibration = o.calibration ?? "native-counts",
    scale = viatomEcgGain(calibration);
  let bytes: Uint8Array | undefined = viatomBytes(input, 31, maxBytes);
  const view = new DataView(bytes.buffer), end = bytes.length - 20;
  if (bytes[0] !== version || view.getUint32(bytes.length - 4, true) !== magic)
    throw new ViatomError("unsupported");
  const preflight = createViatomDeltaDecoder({ channels: 1, maxFramesPerPush: 4096 });
  let samples = 0;
  for (let offset = 10; offset < end; offset += 4096) {
    samples += preflight.push(bytes.subarray(offset, Math.min(end, offset + 4096))).frames;
    if (samples > maxSamples) throw new ViatomError("capacity");
  }
  preflight.finish();
  const header: ViatomEcgRecordHeader<F> = {
    family: o.family, profile: o.profile, fileVersion: version,
    recordingTimeSeconds: view.getUint32(end, true), dataCrc: view.getUint16(end + 4, true),
    magic, integrity: "unverified", header: bytes.slice(0, 10), trailer: bytes.slice(end),
    compressedBytes: end - 10, samples, sampleRateHz: 125, clockBasis: "sample-index",
    codec: "delta8-mask16-v1", calibration,
  };
  let decoder: ReturnType<typeof createViatomDeltaDecoder> | undefined =
    createViatomDeltaDecoder({ channels: 1, maxFramesPerPush: 4096 });
  let cursor = 0, offset = 10;
  const check = () => { if (!bytes || !decoder) throw new ViatomError("closed"); };
  return {
    get closed() { return bytes === undefined; },
    metadata() { check(); return { ...header, header: header.header.slice(), trailer: header.trailer.slice() }; },
    bytes() { check(); return bytes!.slice(); },
    readBlock(count = 256) {
      check();
      count = Math.min(viatomBound(count, 1, 65536), samples - cursor);
      const start = cursor, compressedOffset = offset - 10,
        values = new Int16Array(count), invalid = new Uint8Array(count);
      let written = 0;
      while (written < count) {
        const next = Math.min(end, offset + Math.min(4096, count - written)),
          block = decoder!.push(bytes!.subarray(offset, next));
        offset = next;
        values.set(block.values, written); invalid.set(block.invalid, written);
        written += block.frames;
      }
      cursor += count;
      const done = cursor === samples;
      if (done) decoder!.finish();
      return {
        family: o.family, start, count, done, compressedOffset, nextCompressedOffset: offset - 10,
        wave: {
          values, invalid, unit: "native-count", sampleRateHz: 125, calibration,
          scaleMillivoltsPerCount: scale,
          millivolts: scale === null ? null : Float64Array.from(values, (v, i) => invalid[i] ? NaN : v * scale),
          raw: bytes!.slice(10 + compressedOffset, offset),
        },
      };
    },
    close() { bytes = undefined; decoder = undefined; return { forced: false }; },
  };
}
