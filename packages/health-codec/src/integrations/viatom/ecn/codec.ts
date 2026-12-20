import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import type {
  ViatomEcnState,
  ViatomEcnLive,
  ViatomEcnDiagnosis,
  ViatomEcnJson,
  ViatomEcnFileEntry,
} from "./types.js";
function checked(bytes: Uint8Array, min: number, max: number) {
  if (!(bytes instanceof Uint8Array) || bytes.length < min)
    throw new ViatomError("format");
  if (bytes.length > max) throw new ViatomError("capacity");
}
function state(raw: Uint8Array): ViatomEcnState {
  return {
    state: raw[0],
    durationRaw: new DataView(
      raw.buffer,
      raw.byteOffset,
      raw.byteLength,
    ).getUint16(1, true),
    durationUnit: null,
    mode: raw[3],
    reserved: raw.subarray(4),
    raw,
  };
}
/** Status03 has a four-byte minimum; preserve any extension. Waveforms reserve ten bytes separately. */
export function decodeViatomEcnState(
  bytes: Uint8Array,
  maxBytes = 8192,
): ViatomEcnState {
  checked(bytes, 4, viatomBound(maxBytes, 4, 65535));
  return state(bytes.slice());
}
/** Exact13+channels*points bytes; no tail repair, interleaving, signed16 or cadence inference. Default8192/hard65535. */
export function decodeViatomEcnLive(
  bytes: Uint8Array,
  maxBytes = 8192,
): ViatomEcnLive {
  checked(bytes, 13, viatomBound(maxBytes, 13, 65535));
  const channels = bytes[10],
    pointsPerChannel = new DataView(
      bytes.buffer,
      bytes.byteOffset,
      bytes.byteLength,
    ).getUint16(11, true);
  if (bytes.length !== 13 + channels * pointsPerChannel)
    throw new ViatomError("format");
  const raw = bytes.slice(),
    waveRaw = raw.subarray(10),
    values = raw.subarray(13);
  return {
    state: state(raw.subarray(0, 10)),
    wave: {
      channels,
      pointsPerChannel,
      organization: "channel-major",
      values,
      sdkSignedValues: new Int8Array(
        values.buffer,
        values.byteOffset,
        values.length,
      ),
      unit: "native-count",
      sampleRateHz: null,
      raw: waveRaw,
    },
    raw,
  };
}
function utf8(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      bytes,
    );
  } catch {
    throw new ViatomError("format");
  }
}
/** Strict JSON text (no implicit NUL padding); max256 reported entries, depth32/4096 nodes, finite numbers. Unknown JSON fields survive. */
export function decodeViatomEcnDiagnosis(
  bytes: Uint8Array,
  maxBytes = 8192,
): ViatomEcnDiagnosis {
  checked(bytes, 2, viatomBound(maxBytes, 2, 65535));
  let json: unknown;
  try {
    json = JSON.parse(utf8(bytes));
  } catch {
    throw new ViatomError("format");
  }
  if (
    !json ||
    typeof json !== "object" ||
    Array.isArray(json) ||
    !Object.hasOwn(json, "DiagnosisResult")
  )
    throw new ViatomError("format");
  const entries = (json as Record<string, unknown>).DiagnosisResult;
  if (!Array.isArray(entries)) throw new ViatomError("format");
  if (entries.length > 256) throw new ViatomError("capacity");
  const todo: { value: unknown; depth: number }[] = [{ value: json, depth: 0 }];
  let nodes = 0;
  while (todo.length) {
    const { value, depth } = todo.pop()!;
    if (++nodes > 4096 || depth > 32) throw new ViatomError("capacity");
    if (typeof value === "number" && !Number.isFinite(value))
      throw new ViatomError("format");
    if (value && typeof value === "object") {
      const children = Object.values(value);
      if (children.length + nodes + todo.length > 4096)
        throw new ViatomError("capacity");
      for (const v of children) todo.push({ value: v, depth: depth + 1 });
    }
  }
  return {
    entries: entries as ViatomEcnJson[],
    diagnoses: entries.every((v) => typeof v === "string")
      ? (entries as string[])
      : null,
    json: json as Record<string, ViatomEcnJson>,
    raw: bytes.slice(),
  };
}
function nameBytes(name: string) {
  if (
    typeof name !== "string" ||
    !name.trim() ||
    name === "." ||
    name === ".." ||
    /[\u0000-\u001f\u007f/\\]/u.test(name)
  )
    throw new ViatomError("input");
  const bytes = new TextEncoder().encode(name);
  if (bytes.length > 16 || utf8(bytes) !== name) throw new ViatomError("input");
  return bytes;
}
/** Exact UTF-8 name16 +zero resume offset; rejects truncation and malformed Unicode. */
export function encodeViatomEcnFileName(name: string): Uint8Array {
  const raw = new Uint8Array(20);
  raw.set(nameBytes(name));
  return raw;
}
/** Unsigned count +exact16-byte slots; preserve ordering/duplicates and reject nonzero bytes after NUL. */
export function decodeViatomEcnFileList(
  bytes: Uint8Array,
): readonly ViatomEcnFileEntry[] {
  checked(bytes, 1, 4081);
  if (bytes.length !== 1 + 16 * bytes[0]) throw new ViatomError("format");
  const files: ViatomEcnFileEntry[] = [];
  for (let i = 0; i < bytes[0]; i++) {
    const raw = bytes.slice(1 + i * 16, 17 + i * 16),
      zero = raw.indexOf(0),
      end = zero < 0 ? 16 : zero;
    if (zero >= 0 && raw.subarray(zero).some((v) => v !== 0))
      throw new ViatomError("format");
    const name = utf8(raw.subarray(0, end));
    try {
      nameBytes(name);
    } catch {
      throw new ViatomError("format");
    }
    files.push({ name, raw });
  }
  return files;
}
