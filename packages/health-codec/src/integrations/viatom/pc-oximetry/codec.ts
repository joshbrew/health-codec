import { projectViatomFiveByteWave } from "../five-byte-wave.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { viatomPc80Crc8 } from "../pc80/codec.js";
import type {
  PcOximetryFrame,
  PcOximetryInfo,
  PcOximetryData,
} from "./types.js";
export type PcOximetryRequest =
  | "info-f0"
  | "info-0f"
  | "serial"
  | "branch"
  | "parameters"
  | "wave"
  | "heartbeat";
const requests = {
  "info-f0": [240, 129],
  "info-0f": [15, 131],
  serial: [240, 130],
  branch: [240, 193],
  parameters: [15, 132],
  wave: [15, 133],
  heartbeat: [15, 128],
} as const;
/** Internal canonical AA55 request frame;device facades own the finite supported vocabulary. */
export function encodePcOximetryFrame(
  type: number,
  message: number,
  input: Uint8Array = new Uint8Array(),
): Uint8Array {
  type = viatomBound(type, 0, 255);
  message = viatomBound(message, 0, 255);
  const body = viatomBytes(input, 0, 253),
    raw = new Uint8Array(body.length + 6);
  raw.set([170, 85, type, body.length + 2, message]);
  raw.set(body, 5);
  raw[raw.length - 1] = viatomPc80Crc8(raw.subarray(0, -1));
  return raw;
}
/** Reviewed query/stream/heartbeat requests only. No generic register/clock/serial/code writer. */
export function encodePcOximetryRequest(
  operation: PcOximetryRequest,
  value?: boolean | number,
): Uint8Array {
  if (!Object.hasOwn(requests, operation)) throw new ViatomError("input");
  const [type, id] = requests[operation];
  let body: number[] = [];
  if (operation === "parameters" || operation === "wave") {
    if (typeof value !== "boolean") throw new ViatomError("input");
    body = [value ? 1 : 0];
  } else if (operation === "heartbeat")
    body = [viatomBound(value === undefined ? 5 : (value as number), 0, 255)];
  else if (value !== undefined) throw new ViatomError("input");
  return encodePcOximetryFrame(type, id, Uint8Array.from(body));
}
/** AA55/type/u8-length/message/body/reflectedCRC8(8C/init0). Length counts message+body+CRC.
 * Fixed259-byte scratch;strict failure after corruption,no scan/resync or unbounded append buffer.
 */
export function createPcOximetryDecoder<const F extends string>(family: F) {
  const scratch = new Uint8Array(259);
  let used = 0,
    need = 6,
    failed = false,
    frames = 0,
    ended = false;
  return {
    push(input: Uint8Array): readonly PcOximetryFrame<F>[] {
      if (failed || ended) throw new ViatomError("closed");
      try {
        const bytes = viatomBytes(input, 0, 1048576),
          out: PcOximetryFrame<F>[] = [];
        for (const byte of bytes) {
          if ((used === 0 && byte !== 170) || (used === 1 && byte !== 85))
            throw new ViatomError("format");
          scratch[used++] = byte;
          if (used === 4) {
            if (scratch[3] < 2) throw new ViatomError("format");
            need = 4 + scratch[3];
          }
          if (used === need) {
            if (out.length === 256) throw new ViatomError("capacity");
            const raw = scratch.slice(0, need);
            if (viatomPc80Crc8(raw.subarray(0, -1)) !== raw[need - 1])
              throw new ViatomError("format");
            out.push({
              family,
              command: (raw[2] << 8) | raw[4],
              typeRaw: raw[2],
              messageRaw: raw[4],
              lengthRaw: raw[3],
              payload: raw.slice(5, -1),
              raw,
            });
            frames++;
            used = 0;
            need = 6;
          }
        }
        return out;
      } catch (e) {
        failed = true;
        throw e;
      }
    },
    get bufferedBytes() {
      return used;
    },
    /** Erase retained partial bytes and reset the bounded parser for explicit reuse. */
    reset() {
      scratch.fill(0);
      used = 0;
      need = 6;
      failed = false;
      frames = 0;
      ended = false;
    },
    finish() {
      if (failed || ended) throw new ViatomError("closed");
      if (used) {
        failed = true;
        throw new ViatomError("format");
      }
      ended = true;
      return { frames };
    },
  };
}
const version = (n: number) => `${n >>> 4}.${n & 15}`;
const ascii = (b: Uint8Array) =>
  b.every((n) => n >= 32 && n <= 126) ? String.fromCharCode(...b) : null;
export function decodePcOximetryInfo(
  input: Uint8Array,
  format: "f0" | "0f",
): PcOximetryInfo {
  if (format !== "f0" && format !== "0f") throw new ViatomError("input");
  const raw = viatomBytes(input, format === "f0" ? 3 : 2, 253),
    offset = format === "f0" ? 3 : 2,
    softwareBytes = raw.slice(0, offset - 1),
    nameBytes = raw.slice(offset);
  return {
    kind: "info",
    format,
    raw,
    softwareBytes,
    hardwareByte: raw[offset - 1],
    softwareVersion: Array.from(softwareBytes, version).join("."),
    hardwareVersion: version(raw[offset - 1]),
    nameBytes,
    deviceName: ascii(nameBytes),
    sdkDeviceName: Array.from(nameBytes, (n) =>
      String.fromCharCode(n < 128 ? n : n + 65280),
    ).join(""),
  };
}
/** Internal canonical SDK uppercase hexadecimal nibble text,not a semantic version. */
export const pcOximetryHexVersion = (n: number) =>
  `${(n >>> 4).toString(16).toUpperCase()}.${(n & 15).toString(16).toUpperCase()}`;
/** Shared selected F0 INFO edition with SDK hexadecimal nibble strings. Raw/version/name ownership is unchanged. */
export function decodePcOximetryHexInfo(input: Uint8Array) {
  const base = decodePcOximetryInfo(input, "f0"),
    version = pcOximetryHexVersion;
  return {
    ...base,
    format: "f0" as const,
    versionEncoding: "hex-nibble-text" as const,
    softwareVersion: Array.from(base.softwareBytes, version).join("."),
    hardwareVersion: version(base.hardwareByte),
  };
}
/** Complete reviewed fields plus original extensions;unknown type/message pairs stay opaque.
 * Input is a decoded selected plaintext frame. Ciphertext is not auto-detected or decrypted.
 */
export function decodePcOximetryData<F extends string>(
  frame: PcOximetryFrame<F>,
  family: F,
): PcOximetryData {
  if (!frame || frame.family !== family) throw new ViatomError("input");
  const type = viatomBound(frame.typeRaw, 0, 255),
    id = viatomBound(frame.messageRaw, 0, 255);
  if (frame.command !== ((type << 8) | id)) throw new ViatomError("input");
  const raw = viatomBytes(frame.payload, 0, 253),
    min = (n: number) => {
      if (raw.length < n) throw new ViatomError("format");
    };
  if (type === 240) {
    if (id === 1) return decodePcOximetryInfo(raw, "f0");
    if (id === 2 || id === 65) {
      return {
        kind: id === 2 ? "serial" : "branch",
        raw,
        printableAscii: ascii(raw),
      };
    }
    if (id === 3) {
      min(1);
      return {
        kind: "battery",
        raw,
        quarterRaw: raw[0],
        percentRange: raw[0] < 4 ? [raw[0] * 25, (raw[0] + 1) * 25] : null,
      };
    }
  }
  if (type === 15) {
    if (id === 3) return decodePcOximetryInfo(raw, "0f");
    if (id === 1) {
      min(6);
      const pulseRate = raw[1] | (raw[2] << 8);
      return {
        kind: "parameters",
        raw,
        spo2: raw[0],
        spo2Invalid: raw[0] === 0,
        spo2OutsideDocumentedRange: raw[0] > 100,
        pulseRate,
        pulseInvalid: pulseRate === 0,
        pulseOutsideDocumentedRange: pulseRate > 511,
        perfusionIndexRaw: raw[3],
        perfusionIndexPercent: raw[3] / 10,
        perfusionIndexInvalid: raw[3] === 0,
        probeOff: !!(raw[4] & 2),
        pulseSearching: !!(raw[4] & 4),
        flagsRaw: raw[4],
        batteryFlagsRaw: raw[5],
        batteryQuarter: (raw[5] >>> 6) as 0 | 1 | 2 | 3,
        documentedNominalRateHz: 1,
      };
    }
    if (id === 2) {
      min(5);
      return {
        kind: "wave",
        raw,
        ...projectViatomFiveByteWave(raw),
        unit: "native-count",
        documentedNominalRateHz: 50,
        cadenceVerified: false,
      };
    }
    if (id === 33) {
      min(4);
      return {
        kind: "working-status",
        raw,
        modeRaw: raw[0],
        stepRaw: raw[1],
        parameter1Raw: raw[2],
        parameter2Raw: raw[3],
        mode:
          (
            {
              1: "spot-check",
              2: "continuous",
              3: "menu",
            } as const
          )[raw[0] as 1 | 2 | 3] ?? null,
        interpretation: "native-mode-dependent",
      };
    }
    if (id === 32) {
      min(4);
      const wordBytes = raw.length >= 8 ? 4 : 2,
        view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength),
        redRaw =
          wordBytes === 4 ? view.getUint32(4, true) : view.getUint16(0, true),
        infraredRaw =
          wordBytes === 4 ? view.getUint32(0, true) : view.getUint16(2, true);
      return {
        kind: "optical-frequency",
        raw,
        wordBytes,
        redRaw,
        infraredRaw,
        sdkRedSigned: wordBytes === 4 ? redRaw | 0 : redRaw,
        sdkInfraredSigned: wordBytes === 4 ? infraredRaw | 0 : infraredRaw,
        unit: "native",
        extensions: raw.slice(wordBytes * 2),
      };
    }
    if (id === 0) return { kind: "heartbeat", raw };
    if (id === 4 || id === 5)
      return {
        kind: "stream-ack",
        stream: id === 4 ? "parameters" : "wave",
        raw,
      };
  }
  return { kind: "opaque", typeRaw: type, messageRaw: id, raw };
}
