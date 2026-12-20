import{ViatomError}from"../types.js";
import{viatomBytes,viatomBound}from"../codec.js";
import type{ViatomCheckmeEcgDiagnosis}from"./ecg-types.js";
/** Canonical strict21-byte-header ECG file machinery. Family wrappers own profile/scale and metadata/HR interpretation. */
export function openCheckmeEcg21<const P extends string,const C extends string>(input:Uint8Array,options:{readonly profile:P;readonly calibration:C;readonly maxBytes?:number;readonly maxSamples?:number;readonly scale:((n:number)=>number)|null}){
  const calibration = options.calibration,
    max = viatomBound(options.maxBytes ?? 4194304, 21, 67108864),
    limit = viatomBound(options.maxSamples ?? 1000000, 0, 8000000);
  if (!(input instanceof Uint8Array) || (typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer)) throw new ViatomError("input");
  if (input.length < 21 || input.length > max) throw new ViatomError("capacity");
  const preflight = new DataView(input.buffer,input.byteOffset,input.byteLength),
    hrBytes = preflight.getUint16(0, true),
    waveBytes = preflight.getUint32(2, true);
  if (hrBytes % 2 || waveBytes % 2 || input.length !== 21 + hrBytes + waveBytes)
    throw new ViatomError("format");
  const hrSamples = hrBytes / 2,
    samples = waveBytes / 2;
  if (samples > limit) throw new ViatomError("capacity");
  let bytes: Uint8Array | undefined = viatomBytes(input, 21, max);
  const d = new DataView(bytes.buffer);
  const result = bytes[16],
    ordinary = result !== 255,
    diagnosis: ViatomCheckmeEcgDiagnosis = {
      raw: result,
      status:
        result === 0 ? "regular" : result === 255 ? "poor-signal" : "flags",
      unknownBits: ordinary ? result & 128 : 0,
      highHeartRate: ordinary && !!(result & 1),
      lowHeartRate: ordinary && !!(result & 2),
      highQrs: ordinary && !!(result & 4),
      highSt: ordinary && !!(result & 8),
      lowSt: ordinary && !!(result & 16),
      irregular: ordinary && !!(result & 32),
      prematureBeat: ordinary && !!(result & 64),
    };
  const st = d.getInt16(8, true),
    header = {
      profile: options.profile,
      bytes: bytes.length,
      header: bytes.slice(0, 21),
      integrity: "unverified" as const,
      heartRateBytes: hrBytes,
      waveBytes,
      heartRateSamples: hrSamples,
      samples,
      recordingSeconds: hrSamples,
      documentedSampleRateHz: 500 as const,
      heartRateSampleRateHz: 1 as const,
      clockBasis: "sample-index" as const,
      calibration,
      summary: {
        heartRate: d.getUint16(6, true),
        stRaw: st,
        stMillivolts: st / 100,
        qrsMilliseconds: d.getUint16(10, true),
        pvcs: d.getUint16(12, true),
        qtcMilliseconds: d.getUint16(14, true),
        diagnosis,
        measureMode: bytes[17],
        filterMode: bytes[18],
        qtMilliseconds: d.getUint16(19, true),
      },
    };
  let waveCursor = 0,
    hrCursor = 0;
  const check = () => {
    if (!bytes) throw new ViatomError("closed");
  };
  return {
    get closed() {
      return !bytes;
    },
    metadata() {
      check();
      return structuredClone(header);
    },
    bytes() {
      check();
      return bytes!.slice();
    },
    readBlock(count = 256) {
      check();
      count = Math.min(viatomBound(count, 1, 4096), samples - waveCursor);
      const start = waveCursor;
      waveCursor += count;
      const offset = 21 + hrBytes,
        raw = bytes!.slice(offset + start * 2, offset + waveCursor * 2),
        view = new DataView(raw.buffer),
        values = new Int16Array(count),
        millivolts =
          options.scale ? new Float64Array(count) : null;
      for (let i = 0; i < count; i++) {
        values[i] = view.getInt16(i * 2, true);
        if (millivolts) millivolts[i] = options.scale!(values[i]);
      }
      return {
        start,
        count,
        done: waveCursor === samples,
        data: {
          values,
          millivolts,
          raw,
          unit: "native-count" as const,
          sampleRateHz: 500 as const,
          clockBasis: "sample-index" as const,
        },
      };
    },
    readHeartRateBlock(count = 256) {
      check();
      count = Math.min(viatomBound(count, 1, 4096), hrSamples - hrCursor);
      const start = hrCursor;
      hrCursor += count;
      const raw = bytes!.slice(21 + start * 2, 21 + hrCursor * 2),
        view = new DataView(raw.buffer),
        values = new Uint16Array(count),
        invalid = new Uint8Array(count);
      for (let i = 0; i < count; i++) {
        values[i] = view.getUint16(i * 2, true);
        invalid[i] = values[i] === 0 ? 1 : 0;
      }
      return {
        start,
        count,
        done: hrCursor === hrSamples,
        data: {
          values,
          invalid,
          raw,
          unit: "bpm" as const,
          sampleRateHz: 1 as const,
          clockBasis: "sample-index" as const,
        },
      };
    },
    close() {
      bytes = undefined;
      return { forced: false as const };
    },
  };
}
