import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { pc80Words } from "./words.js";
import type { ViatomPc80Frame, ViatomPc80DecodeOptions, ViatomPc80Packet,
  ViatomPc80Wave, ViatomPc80Calibration } from "./types.js";
/** PC-family reflected CRC8,poly8C/init0. Distinct from Oxy/ER CRC;input excludes the CRC byte. */
export function viatomPc80Crc8(bytes: Uint8Array): number {
  if (!(bytes instanceof Uint8Array)) throw new ViatomError("input");
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? (crc >>> 1) ^ 0x8c : crc >>> 1;
  }
  return crc;
}
/** Pure native A5/command/u8-length/payload/CRC encoder. No I/O or automatic ACK/control policy. */
export function encodeViatomPc80Request(command: number, payload: Uint8Array = new Uint8Array()): Uint8Array {
  command = viatomBound(command, 0, 255);
  const body = viatomBytes(payload, 0, 255), raw = new Uint8Array(body.length + 4);
  raw.set([0xa5, command, body.length]); raw.set(body, 3);
  raw[raw.length - 1] = viatomPc80Crc8(raw.subarray(0, -1));
  return raw;
}
/** Strict bounded fragment decoder. No resync/discard/retry after corruption;reset is explicit. */
export function createViatomPc80Decoder(options: { readonly maxChunkBytes?: number; readonly maxFramesPerPush?: number } = {}) {
  const maxChunk = viatomBound(options.maxChunkBytes ?? 16384, 1, 16384),
    maxFrames = viatomBound(options.maxFramesPerPush ?? 64, 1, 64), pending = new Uint8Array(259);
  let used = 0, need = 4, frames = 0, failed = false, ended = false;
  return {
    push(input: Uint8Array): readonly ViatomPc80Frame[] {
      if (failed || ended) throw new ViatomError("closed");
      try {
        const bytes = viatomBytes(input, 0, maxChunk), out: ViatomPc80Frame[] = [];
        for (const b of bytes) {
          if (!used && b !== 0xa5) throw new ViatomError("format");
          pending[used++] = b;
          if (used === 3) need = 4 + pending[2];
          if (used === need) {
            if (out.length === maxFrames) throw new ViatomError("capacity");
            const raw = pending.slice(0, need);
            if (viatomPc80Crc8(raw.subarray(0, -1)) !== raw[need - 1]) throw new ViatomError("format");
            out.push({ command: raw[1], payload: raw.slice(3, -1), raw }); frames++;
            used = 0; need = 4;
          }
        }
        return out;
      } catch (e) { failed = true; throw e; }
    },
    finish() {
      if (failed) throw new ViatomError("closed");
      if (used) { failed = true; throw new ViatomError("format"); }
      ended = true; return { frames };
    },
    stats() { return { frames, pendingBytes: used, failed, ended }; },
    reset() { used = 0; need = 4; frames = 0; failed = false; ended = false; },
  };
}
const gain = (code: number) => code === 0 ? 0.5 : code === 1 || code === 2 || code === 4 ? code : null;
function wave(input: Uint8Array, calibration: ViatomPc80Calibration): ViatomPc80Wave {
  if (input.length !== 50) throw new ViatomError("format");
  return { ...pc80Words(input,calibration === "native-counts"?null:1/330,calibration === "native-counts"?undefined:330),unit: "native-count", documentedNominalRateHz: 150, calibration };
}
/** Decode an explicitly framed PC80 payload. AA needs a known transfer mode;unknown commands/structures remain opaque raw data. */
export function decodeViatomPc80Packet(frame: ViatomPc80Frame, options: ViatomPc80DecodeOptions = {}): ViatomPc80Packet {
  if (!frame || !Number.isInteger(frame.command) || frame.command < 0 || frame.command > 255 || !options)
    throw new ViatomError("input");
  const raw = viatomBytes(frame.payload, 0, 255), command = frame.command,
    calibration = options.calibration ?? "native-counts", mode = options.transferMode ?? "unknown";
  if (!["native-counts", "documented-centered-1/330"].includes(calibration) || !["unknown", "continuous", "recording"].includes(mode))
    throw new ViatomError("input");
  const length = (n: number) => { if (raw.length !== n) throw new ViatomError("format"); };
  if (command === 0x11) {
    if (![6, 8].includes(raw.length)) throw new ViatomError("format");
    return { kind: "info", softwareBytes: raw.slice(0, -2), hardwareBcd: raw.at(-2)!, algorithmBcd: raw.at(-1)!, serial: null, raw };
  }
  if (command === 0xff) {
    length(1); const n = raw[0];
    return { kind: "battery", levelRaw: n, quarterRange: n < 4 ? [n * 25, (n + 1) * 25] : null, raw };
  }
  if (command === 0x55) {
    length(14); return { kind: "transfer", deviceType: raw[0], flagsRaw: raw[1],
      filterMode: raw[1] >>> 7, transferMode: raw[1] & 1 ? "recording" : "continuous", serialBytes: raw.slice(2), raw };
  }
  if (command === 0xaa && mode !== "unknown") {
    if (mode === "recording") {
      if (!raw.length) throw new ViatomError("format");
      return { kind: "record-chunk", sequence: raw[0], bytes: raw.slice(1), raw };
    }
    if (raw.length === 1) return { kind: "continuous-end", sequence: raw[0], raw };
    length(54); const flags = raw[53], gainCode = (flags >>> 4) & 7, voltageRaw = ((flags & 15) << 8) | raw[52];
    return { kind: "continuous", sequence: raw[0], wave: wave(raw.subarray(1, 51), calibration),
      heartRate: raw[51], heartRateInvalid: raw[51] === 0, leadOff: (flags & 128) !== 0,
      gainCode, displayGain: gain(gainCode), flagsRaw: flags, voltageRaw, voltageVolts: voltageRaw / 1000, raw };
  }
  if (command === 0xdd) {
    if (raw.length < 6) throw new ViatomError("format");
    const structureCode = raw[5] & 7, gainCode = (raw[2] >>> 4) & 7, data = raw.slice(6);
    let decodedWave: ViatomPc80Wave | null = null, result = null;
    if (structureCode === 0) length(6);
    else if (structureCode === 1) { length(56); decodedWave = wave(data, calibration); }
    else if (structureCode === 2) {
      length(15); result = { calendarBcd: data.slice(0, 7), heartRate: data[7], resultCode: data[8], raw: data.slice() };
    }
    return { kind: "fast", sequence: raw[0], gainCode, displayGain: gain(gainCode),
      channelCode: raw[3] >>> 6, measureMode: (raw[3] >>> 4) & 3, measureStage: raw[3] & 15,
      heartRate: raw[4], leadOff: (raw[5] & 128) !== 0, structureCode, wave: decodedWave, result, data, raw };
  }
  return { kind: "opaque", command, raw };
}
