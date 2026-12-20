import { createMllpDecoder } from "../hl7-v2/mllp.js";
import {
  MindrayAseriesError as E,
  type MindrayAseriesCodecOptions,
  type MindrayAseriesSerialOptions,
  type MindrayAseriesSerialFrame,
  type MindrayAseriesSerialBatch,
  type MindrayAseriesSerialDecoder,
  type MindrayAseriesErrorCode,
} from "./types.js";
const maxPayload = 16777212;
function bytes(value: unknown): asserts value is Uint8Array {
  if (!(value instanceof Uint8Array) || !(value.buffer instanceof ArrayBuffer))
    throw new E("input");
}
function bounded(n: unknown, min: number, max: number): number {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new E("input");
  return n;
}
function config(value: MindrayAseriesCodecOptions, stream = false) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new E("input");
  const d = Object.getOwnPropertyDescriptors(value),
    keys = [
      "profile",
      "maxMessageBytes",
      ...(stream ? ["maxChunkBytes", "maxFramesPerChunk"] : []),
    ];
  if (
    Reflect.ownKeys(d).some(
      (k) => typeof k !== "string" || !keys.includes(k),
    ) ||
    Object.values(d).some((v) => !("value" in v))
  )
    throw new E("input");
  const o = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.value]));
  if (o.profile !== "a-series-dsp-03.03.00") throw new E("input");
  return {
    profile: o.profile as "a-series-dsp-03.03.00",
    max: bounded(o.maxMessageBytes ?? 1048576, 1, maxPayload),
    chunk: bounded(o.maxChunkBytes ?? 65536, 1, 1048576),
    frames: bounded(o.maxFramesPerChunk ?? 64, 1, 4096),
  };
}
// Generate the small lookup from the polynomial;no manufacturer table/runtime is copied.
const table = /* @__PURE__ */ (() => {
  const table = new Uint16Array(256);
  for (let i = 0; i < 256; i++) {
    let v = i;
    for (let j = 0; j < 8; j++) v = (v >>> 1) ^ (v & 1 ? 0x8408 : 0);
    table[i] = v;
  }
  return table;
})();
function crc(input: Uint8Array) {
  let value = 0;
  for (const b of input) value = (value >>> 8) ^ table[(value ^ b) & 255];
  return value;
}
/** Exact guide Appendix A CRC over payload bytes only. Empty input returns0.
 * Pure calculation accepts binary octets,including bytes forbidden inside an MLLP body;max16MiB-4. */
export function mindrayAseriesCrc(input: Uint8Array): number {
  bytes(input);
  if (input.length > maxPayload) throw new E("capacity");
  return crc(input);
}
function verify(
  raw: Uint8Array,
  c: ReturnType<typeof config>,
): MindrayAseriesSerialFrame {
  if (
    raw.length < 8 ||
    raw[0] !== 11 ||
    raw[raw.length - 2] !== 28 ||
    raw[raw.length - 1] !== 13
  )
    throw new E("format");
  const payload = raw.subarray(1, raw.length - 6);
  if (payload.length > c.max) throw new E("capacity");
  if (payload.some((b) => b === 11 || b === 28)) throw new E("format");
  const checksumText = String.fromCharCode(
    ...raw.subarray(raw.length - 6, raw.length - 2),
  );
  if (!/^[0-9a-fA-F]{4}$/.test(checksumText)) throw new E("format");
  const checksum = Number.parseInt(checksumText, 16);
  if (crc(payload) !== checksum) throw new E("checksum");
  return Object.freeze({
    profile: c.profile,
    transport: "serial-crc",
    raw,
    payload,
    checksum,
    checksumText,
  });
}
/** One complete serial frame;copies the caller's visible bytes once. Does not open/write a port or interpret payload. */
export function decodeMindrayAseriesSerial(
  input: Uint8Array,
  options: MindrayAseriesCodecOptions,
): MindrayAseriesSerialFrame {
  const c = config(options);
  bytes(input);
  if (input.length > c.max + 7) throw new E("capacity");
  return verify(Uint8Array.from(input), c);
}
/** Pure serial framing,not an observation request/ACK grant. Payload remains exact;no field/clock/version repair. */
export function encodeMindrayAseriesSerial(
  payload: Uint8Array,
  options: MindrayAseriesCodecOptions,
): MindrayAseriesSerialFrame {
  const c = config(options);
  bytes(payload);
  if (payload.length > c.max) throw new E("capacity");
  if (!payload.length || payload.some((b) => b === 11 || b === 28))
    throw new E("format");
  const raw = new Uint8Array(payload.length + 7),
    checksum = crc(payload),
    checksumText = checksum.toString(16).toUpperCase().padStart(4, "0");
  raw[0] = 11;
  raw.set(payload, 1);
  for (let i = 0; i < 4; i++)
    raw[1 + payload.length + i] = checksumText.charCodeAt(i);
  raw[raw.length - 2] = 28;
  raw[raw.length - 1] = 13;
  return Object.freeze({
    profile: c.profile,
    transport: "serial-crc",
    raw,
    payload: raw.subarray(1, 1 + payload.length),
    checksum,
    checksumText,
  });
}
/** Same canonical MLLP framer used by Ethernet;explicitly removes and verifies the serial-only CRC suffix.
 * No background queue,SDK,serial backend,character decoding or patient/measurement inference. */
export function createMindrayAseriesSerialDecoder(
  options: MindrayAseriesSerialOptions,
): MindrayAseriesSerialDecoder {
  const c = config(options, true),
    native = createMllpDecoder({
      maxMessageBytes: c.max + 4,
      maxChunkBytes: c.chunk,
      maxFramesPerChunk: c.frames,
    });
  let failed = false;
  const bad = (
    error: MindrayAseriesErrorCode,
    frames: MindrayAseriesSerialFrame[] = [],
  ): MindrayAseriesSerialBatch => {
    failed = true;
    native.reset();
    return Object.freeze({
      status: "error",
      frames: Object.freeze(frames),
      pendingBytes: 0,
      error,
    });
  };
  const decode = (
    batch: ReturnType<typeof native.push>,
  ): MindrayAseriesSerialBatch => {
    const frames: MindrayAseriesSerialFrame[] = [];
    for (const f of batch.frames) {
      try {
        frames.push(verify(f.raw, c));
      } catch (e) {
        return bad(e instanceof E ? e.code : "format", frames);
      }
    }
    if (batch.status === "error")
      return bad(
        batch.error === "capacity"
          ? "capacity"
          : batch.error === "truncated"
            ? "truncated"
            : batch.error === "input"
              ? "input"
              : "format",
        frames,
      );
    return Object.freeze({
      status: "ok",
      frames: Object.freeze(frames),
      pendingBytes: batch.pendingBytes,
    });
  };
  return Object.freeze({
    push(input: Uint8Array) {
      if (failed) return bad("failed");
      return decode(native.push(input));
    },
    finish() {
      if (failed) return bad("failed");
      return decode(native.finish());
    },
    reset() {
      native.reset();
      failed = false;
    },
    stats() {
      const s = native.stats();
      return Object.freeze({ ...s, failed: failed || s.failed });
    },
  });
}
/** Internal demand adapter:locate a candidate boundary,then let the canonical MLLP/CRC decoder validate it.
 * Stops exactly where the receiver stops. No byte-at-a-time push objects,successor-frame decode or frame queue. */
export function createAseriesSerialFeedDecoder(
  options: MindrayAseriesSerialOptions,
) {
  const c = config(options, true);
  let decoder: MindrayAseriesSerialDecoder | undefined =
      createMindrayAseriesSerialDecoder(options),
    tailFs = false;
  let last = decoder.stats();
  return Object.freeze({
    feed(
      input: Uint8Array,
      emit: (frame: MindrayAseriesSerialFrame) => boolean | void,
    ): number {
      if (!decoder) throw new E("closed");
      bytes(input);
      if (input.length > c.chunk) throw new E("capacity");
      if (typeof emit !== "function") throw new E("input");
      let offset = 0,
        frames = 0;
      while (offset < input.length) {
        const marker = tailFs ? -1 : input.indexOf(0x1c, offset);
        const end = tailFs
          ? offset + 1
          : marker < 0
            ? input.length
            : Math.min(marker + 2, input.length);
        const part = input.subarray(offset, end),
          batch = decoder.push(part);
        last = decoder.stats();
        tailFs =
          batch.status === "ok" &&
          last.pendingBytes > 0 &&
          part[part.length - 1] === 0x1c;
        offset = end;
        if (batch.status === "error") throw new E(batch.error);
        for (const frame of batch.frames) {
          if (++frames > c.frames) throw new E("capacity");
          if (emit(frame) === false) return offset;
        }
      }
      return offset;
    },
    stats: () => Object.freeze({ ...last, closed: decoder === undefined }),
    close() {
      decoder = undefined;
      tailFs = false;
      last = Object.freeze({
        pendingBytes: 0,
        capacityBytes: 0,
        failed: last.failed,
      });
    },
  });
}
