import { ViatomError } from "../types.js";
import {
  viatomBytes,
  createViatomDecoder,
  encodeViatomRequest,
} from "../codec.js";
import { readViatomInfo38 } from "../info38.js";
import { projectViatomFiveByteWave } from "../five-byte-wave.js";
import { encodeViatomFileName } from "../files.js";
import type {
  ViatomPf10Aw1Info,
  ViatomPf10Aw1Config,
  ViatomPf10Aw1Live,
  ViatomPf10Aw1FileList,
  ViatomPf10Aw1Frame,
} from "./types.js";
/** Canonical bounded A5/complement/u8-status/u8-counter/u16-length/CRC07 framing. */
export function createViatomPf10Aw1Decoder(maxPayloadBytes?: number) {
  const d = createViatomDecoder("pf10aw1", maxPayloadBytes);
  // The selected A5 family always supplies command;the canonical Oxy55 decoder can omit it.
  return {
    get bufferedBytes() {
      return d.bufferedBytes;
    },
    reset: d.reset,
    push: (input: Uint8Array) => d.push(input) as readonly ViatomPf10Aw1Frame[],
  };
}
/** Finite data-access vocabulary. Clock/config/reset/factory/auth writes are deliberately not general commands. */
export type ViatomPf10Aw1Command =
  0 | 2 | 3 | 225 | 228 | 241 | 242 | 243 | 244;
export function encodeViatomPf10Aw1Request(
  command: ViatomPf10Aw1Command,
  sequence = 0,
  payload: Uint8Array = new Uint8Array(),
): Uint8Array {
  if (
    ![0, 2, 3, 225, 228, 241, 242, 243, 244].includes(command) ||
    !(payload instanceof Uint8Array)
  )
    throw new ViatomError("input");
  if (command === 2 || command === 3) {
    if (payload.length !== 1 || payload[0] > 1) throw new ViatomError("input");
  } else if (command === 242) {
    if (
      payload.length !== 20 ||
      payload.slice(16).some((n) => n !== 0) ||
      decodeViatomPf10Aw1FileList(Uint8Array.of(1, ...payload.slice(0, 16)))
        .entries[0].requestName === null
    )
      throw new ViatomError("input");
  } else if (command === 243) {
    if (payload.length !== 4) throw new ViatomError("input");
  } else if (payload.length) throw new ViatomError("input");
  return encodeViatomRequest("pf10aw1", command, sequence, payload);
}
/** Shared38-byte INFO fields;PF fileVersion is byte17,18..19 remain reserved. Serial uses SDK UTF-8/cap18. */
export function decodeViatomPf10Aw1Info(input: Uint8Array): ViatomPf10Aw1Info {
  const raw = viatomBytes(input, 38, 8192),
    { projectId: _, ...fields } = readViatomInfo38(raw, "sdk-utf8");
  return {
    ...fields,
    family: "pf10aw1",
    headerProfile: "pf10aw1-sdk139-info38",
    serialLengthRaw: raw[37],
    reserved18To19: raw.slice(18, 20),
    reserved33To36: raw.slice(33, 37),
    extensions: raw.slice(38 + Math.min(raw[37], 18)),
  };
}
/** Complete18-byte minimum config;unknown codes and byte17's signed SDK view survive. */
export function decodeViatomPf10Aw1Config(
  input: Uint8Array,
): ViatomPf10Aw1Config {
  const raw = viatomBytes(input, 18, 65535);
  return {
    kind: "config",
    spo2Low: raw[0],
    pulseHigh: raw[1],
    pulseLow: raw[2],
    alarmSwitchRaw: raw[3],
    alarmEnabled: raw[3] === 1,
    measureModeRaw: raw[4],
    beepSwitchRaw: raw[5],
    beepEnabled: raw[5] === 1,
    languageRaw: raw[6],
    bleSwitchRaw: raw[7],
    bleEnabled: raw[7] === 1,
    energySavingModeRaw: raw[8],
    reserved9To16: raw.slice(9, 17),
    utcRaw: raw[17],
    sdkUtcSigned: raw[17] >= 128 ? raw[17] - 256 : raw[17],
    extensions: raw.slice(18),
    raw,
  };
}
/** Commands04/05/06 are unsolicited parameters/wave/status;no classic cadence/invalid-value policy is borrowed. */
export function decodeViatomPf10Aw1Live(
  command: 4 | 5 | 6,
  input: Uint8Array,
): ViatomPf10Aw1Live {
  if (![4, 5, 6].includes(command)) throw new ViatomError("input");
  const raw = viatomBytes(input, command === 6 ? 4 : 5, 65535);
  if (command === 4)
    return {
      kind: "parameters",
      spo2: raw[0],
      pulseRate: raw[1],
      perfusionIndexRaw: raw[2],
      perfusionIndexPercent: raw[2] / 10,
      flagsRaw: raw[3],
      probeOff: !!(raw[3] & 2),
      batteryFlagsRaw: raw[4],
      batteryQuarter: (raw[4] >>> 6) as 0 | 1 | 2 | 3,
      validity: "not-specified",
      extensions: raw.slice(5),
      raw,
    };
  if (command === 5) {
    const w = projectViatomFiveByteWave(raw);
    return {
      kind: "wave",
      ...w,
      sdkInvertedSamples: w.samples.map((n) => 127 - n),
      sampleRateHz: null,
      cadenceVerified: false,
      unit: "native-count",
      raw,
    };
  }
  return {
    kind: "working-status",
    modeRaw: raw[0],
    stepRaw: raw[1],
    parameter1LowRaw: raw[2],
    parameter2Raw: raw[3],
    parameter1: raw[2] + ([2, 3].includes(raw[0]) ? raw[3] << 8 : 0),
    mode:
      ({ 1: "spot-check", 2: "continuous", 3: "menu" } as const)[
        raw[0] as 1 | 2 | 3
      ] ?? null,
    step:
      (["prepare", "measuring", "saved", "short-not-saved"] as const)[raw[1]] ??
      null,
    extensions: raw.slice(4),
    raw,
  };
}
/** All counted slots are retained,including UTF-8/unsafe names that the selected ASCII request path cannot send. */
export function decodeViatomPf10Aw1FileList(
  input: Uint8Array,
): ViatomPf10Aw1FileList {
  const raw = viatomBytes(input, 1, 65535),
    count = raw[0],
    end = 1 + count * 16;
  if (raw.length < end) throw new ViatomError("format");
  return {
    count,
    entries: Array.from({ length: count }, (_, index) => {
      const rawName = raw.slice(1 + index * 16, 17 + index * 16),
        zero = rawName.indexOf(0),
        at = zero < 0 ? 16 : zero,
        body = rawName.slice(0, at);
      let requestName: string | null = null;
      if (
        body.every((n) => n < 128) &&
        rawName.slice(at).every((n) => n === 0)
      ) {
        const name = new TextDecoder().decode(body);
        try {
          encodeViatomFileName("oxy2", name);
          requestName = name;
        } catch {}
      }
      return {
        index,
        rawName,
        utf8: new TextDecoder().decode(rawName),
        requestName,
      };
    }),
    extensions: raw.slice(end),
    raw,
  };
}
