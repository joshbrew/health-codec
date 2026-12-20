import type {ViatomCheckmeStreamDecoder}from"../checkme/stream-types.js";
import { ViatomError } from "../types.js";
import { viatomBytes, viatomBound } from "../codec.js";
import type {ViatomCheckmeStreamFramingOptions}from"./stream-types.js";
export interface Checkme43Policy<P extends string,R extends number,C extends string,PR extends number|null> {
  readonly profile:P; readonly sampleRateHz:R; readonly calibration:C;
  readonly headerByte3:"preserve"|number;
  readonly scale:readonly[number,number,number]|null;
  readonly ppgSampleRateHz:PR;
}
/** Canonical inspected43-byte payload. Family policy supplies rate and explicit scale;no checksum/clock inference. */
export function decodeCheckme43<P extends string,R extends number,C extends string,PR extends number|null>(input:Uint8Array,o:Checkme43Policy<P,R,C,PR>){
  const raw=viatomBytes(input,43,43);
  if(raw[0]!==165||raw[1]!==90||raw[2]!==43||(o.headerByte3!=="preserve"&&raw[3]!==o.headerByte3))throw new ViatomError("format");
  const d = new DataView(raw.buffer),
    ecg = new Int16Array(5),
    ppg = new Uint16Array(5),
    millivolts = o.scale === null ? null : new Float64Array(5);
  for (let i = 0; i < 5; i++) {
    ecg[i] = d.getInt16(4 + 2 * i, true);
    ppg[i] = d.getUint16(25 + 2 * i, true);
    if (millivolts)
      millivolts[i] =
        ((ecg[i] * o.scale![0]) / o.scale![1]) * o.scale![2];
  }
  return {
    profile: o.profile,
    headerByte3: raw[3],
    integrity: "not-established" as const,
    raw,
    parameters: {
      heartRate: d.getUint16(14, true),
      qrsRaw: d.getUint16(16, true),
      stRaw: d.getUint16(18, true),
      pvcsRaw: d.getUint16(20, true),
      rWaveMarkCode: raw[22],
      rWaveMark: raw[22] === 1,
      ecgNote: raw[23],
      pulseRate: d.getUint16(35, true),
      oxygenSaturation: raw[37],
      perfusionIndexRaw: raw[38],
      perfusionIndexPercent: raw[38] / 10,
      pulseMarkCode: raw[39],
      pulseMark: raw[39] === 1,
      oxygenNote: raw[40],
      batteryPercent: raw[42],
      reserved: Uint8Array.of(raw[24], raw[41]),
    },
    ecg: {
      values: ecg,
      millivolts,
      calibration: o.calibration,
      raw: raw.slice(4, 14),
      unit: "native-count" as const,
      sampleRateHz: o.sampleRateHz,
      clockBasis: "sample-index-within-frame" as const,
    },
    ppg: {
      values: ppg,
      raw: raw.slice(25, 35),
      unit: "native-count" as const,
      sampleRateHz: o.ppgSampleRateHz,
      clockBasis: "sample-index-within-frame" as const,
    },
  };
}

/** Canonical bounded43-byte framer;strict prefix/length,raw owned packets,no resync or checksum fiction. */
export function createCheckme43Decoder(options:ViatomCheckmeStreamFramingOptions):ViatomCheckmeStreamDecoder{
  const o = options,
    max = viatomBound(options.maxChunkBytes ?? 16384, 1, 65536),
    limit = viatomBound(options.maxFramesPerPush ?? 64, 1, 1024),
    buffer = new Uint8Array(43);
  let used = 0,
    frames = 0,
    failed = false;
  return {
    push(input) {
      if (failed) throw new ViatomError("closed");
      try {
        const b = viatomBytes(input, 1, max),
          out = [];
        for (const byte of b) {
          buffer[used++] = byte;
          if (
            (used === 1 && byte !== 165) ||
            (used === 2 && byte !== 90) ||
            (used === 3 && byte !== 43) ||
            (used === 4 &&
              o.headerByte3 !== "preserve" &&
              byte !== o.headerByte3)
          )
            throw new ViatomError("format");
          if (used === 43) {
            if (out.length >= limit) throw new ViatomError("capacity");
            out.push(buffer.slice());
            frames++;
            used = 0;
          }
        }
        return out;
      } catch (e) {
        failed = true;
        throw e;
      }
    },
    finish() {
      if (failed) throw new ViatomError("closed");
      if (used) {
        failed = true;
        throw new ViatomError("format");
      }
      return { frames };
    },
    stats: () => ({ frames, pendingBytes: used, failed }),
  };
}
