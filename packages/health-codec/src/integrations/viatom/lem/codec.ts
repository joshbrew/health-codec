import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes, viatomCrc8 } from "../codec.js";
import type {
  ViatomLemFrame,
  ViatomLemData,
  ViatomLemMassageMode,
} from "./types.js";
const modes: readonly ViatomLemMassageMode[] = Object.freeze([
  "vitality",
  "dynamic",
  "hammering",
  "soothing",
  "automatic",
]);
const minutes = (n: number): 15 | 10 | 5 | null =>
  n === 0 ? 15 : n === 1 ? 10 : n === 2 ? 5 : null;
/** Only audited readonly queries. Source CRC includes its still-zero checksum slot and excludes the final FE. */
export function encodeViatomLemQuery(query: "info" | "battery"): Uint8Array {
  if (query !== "info" && query !== "battery") throw new ViatomError("input");
  const raw = new Uint8Array(query === "info" ? 9 : 10);
  raw.set([
    85,
    170,
    0,
    0,
    0,
    query === "info" ? 128 : 2,
    query === "info" ? 0 : 1,
  ]);
  raw[raw.length - 2] = viatomCrc8(raw.subarray(0, -1));
  raw[raw.length - 1] = 254;
  return raw;
}
/** Strict aligned SDK27 frame policy; source receive path checks neither trailer byte. */
export function createViatomLemDecoder(maxFrameBytes = 264) {
  const max = viatomBound(maxFrameBytes, 9, 264),
    scratch = new Uint8Array(max);
  let used = 0,
    expected = 7,
    failed = false,
    ended = false,
    frames = 0;
  return {
    get bufferedBytes() {
      return used;
    },
    reset() {
      scratch.fill(0);
      used = 0;
      expected = 7;
      failed = ended = false;
      frames = 0;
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
    push(input: Uint8Array): readonly ViatomLemFrame[] {
      if (failed || ended) throw new ViatomError("closed");
      try {
        const bytes = viatomBytes(input, 0, 65536),
          out: ViatomLemFrame[] = [];
        for (const b of bytes) {
          if ((used === 0 && b !== 85) || (used === 1 && b !== 170))
            throw new ViatomError("format");
          if (used === max) throw new ViatomError("capacity");
          scratch[used++] = b;
          if (used === 7) {
            expected = 9 + scratch[6];
            if (expected > max) throw new ViatomError("capacity");
          }
          if (used === expected) {
            if (out.length === 256) throw new ViatomError("capacity");
            const raw = scratch.slice(0, used);
            out.push({
              family: "lem1",
              command: raw[5],
              payloadLengthRaw: raw[6],
              headerReservedRaw: raw.slice(2, 5),
              raw,
              payload: raw.slice(7, -2),
              trailerRaw: raw.slice(-2),
              integrity: "header-length-only-no-trailer-validation",
            });
            frames++;
            used = 0;
            expected = 7;
          }
        }
        return out;
      } catch (e) {
        failed = true;
        throw e;
      }
    },
  };
}
/** Complete source fields. Six bytes are required for INFO, fixing the SDK's five-byte admission/six-byte read inconsistency. */
export function decodeViatomLemData(frame: ViatomLemFrame): ViatomLemData {
  if (
    !frame ||
    frame.family !== "lem1" ||
    frame.integrity !== "header-length-only-no-trailer-validation"
  )
    throw new ViatomError("input");
  const all = viatomBytes(frame.raw, 9, 264);
  if (
    all[0] !== 85 ||
    all[1] !== 170 ||
    all.length !== all[6] + 9 ||
    frame.payloadLengthRaw !== all[6] ||
    frame.command !== all[5]
  )
    throw new ViatomError("format");
  const raw = all.slice(7, -2),
    command = all[5];
  if (command === 129 && raw.length >= 6)
    return {
      kind: "info",
      raw,
      reservedRaw: raw[0],
      batteryRaw: raw[1],
      batteryOutsideDocumentedRange: raw[1] < 1 || raw[1] > 100,
      heatModeRaw: raw[2],
      heatMode: raw[2] === 1,
      heatModeOutsideDocumentedRange: raw[2] > 1,
      massageModeRaw: raw[3],
      massageMode: modes[raw[3]] ?? null,
      massageLevelRaw: raw[4],
      massageLevelOutsideDocumentedRange: raw[4] > 15,
      massageTimeRaw: raw[5],
      configuredMinutes: minutes(raw[5]),
      extensions: raw.slice(6),
    };
  if (command >= 2 && command <= 6 && raw.length) {
    const valueRaw = raw[0],
      common = { raw, valueRaw, extensions: raw.slice(1) };
    if (command === 2)
      return {
        kind: "battery",
        raw,
        batteryRaw: valueRaw,
        outsideDocumentedRange: valueRaw < 1 || valueRaw > 100,
        extensions: raw.slice(1),
      };
    if (command === 3)
      return {
        kind: "setting",
        ...common,
        field: "heatMode",
        value: valueRaw === 1,
        outsideDocumentedRange: valueRaw > 1,
      };
    if (command === 4)
      return {
        kind: "setting",
        ...common,
        field: "massageMode",
        value: modes[valueRaw] ?? null,
      };
    if (command === 5)
      return {
        kind: "setting",
        ...common,
        field: "massageLevel",
        value: valueRaw,
        outsideDocumentedRange: valueRaw > 15,
      };
    return {
      kind: "setting",
      ...common,
      field: "massageTime",
      value: minutes(valueRaw),
    };
  }
  return {
    kind: "opaque",
    command,
    raw,
    reason:
      command === 129
        ? "short-info"
        : command >= 2 && command <= 6
          ? "short-scalar"
          : command === 1
            ? "device-switch-unparsed"
            : "unknown-command",
  };
}
