import { EsphomeNativeError as E } from "./native-error.js";
import {
  nativeInteger,
  decodeEsphomeProtobuf,
  encodeEsphomeProtobuf,
} from "./native-protobuf.js";
import type {
  EsphomeProtobufLimits,
  EsphomeDecodedProtobuf,
} from "./native-protobuf.js";
import { esphomeNativeSchemas } from "./native-schema.js";
import type {
  EsphomeNativeMessageName,
  EsphomeNativeMessage,
} from "./native-messages.js";
export type EsphomeNativePacket = {
  readonly type: number;
  readonly payload: Uint8Array;
  /** Owned exact plaintext frame or authenticated/decrypted Noise data body,as indicated by format. Never asserts ciphertext authentication itself. */ readonly bytes: Uint8Array;
  readonly format: "plaintext" | "noise-data";
  readonly trailing: Uint8Array;
};
export type EsphomeNativeWireMessageName = {
  [N in EsphomeNativeMessageName]: Schemas[N] extends { readonly id: number }
    ? N
    : never;
}[EsphomeNativeMessageName];
export type EsphomeKnownNativePacket = {
  [N in EsphomeNativeWireMessageName]: {
    readonly kind: "message";
    readonly name: N;
    readonly message: EsphomeDecodedProtobuf<N>;
    readonly packet: EsphomeNativePacket;
  };
}[EsphomeNativeWireMessageName];
export interface EsphomeUnknownNativePacket {
  readonly kind: "unknown";
  readonly type: number;
  readonly packet: EsphomeNativePacket;
}
export interface EsphomeNativeFrameOptions {
  readonly format: "plaintext" | "noise";
  /** Complete payload default65,535,max1MiB;Noise always max65,535. */ readonly maxPayloadBytes?: number;
  /** Per push default1MiB,max8MiB. */ readonly maxChunkBytes?: number;
}
export interface EsphomeNoiseFrame {
  readonly format: "noise";
  readonly bytes: Uint8Array;
  readonly payload: Uint8Array;
}
type Schemas = typeof esphomeNativeSchemas;
export function esphomeNativeMessageId<N extends EsphomeNativeMessageName>(
  name: N,
): Schemas[N] extends { readonly id: infer I } ? I : undefined {
  if (typeof name !== "string" || !Object.hasOwn(esphomeNativeSchemas, name))
    throw new E("input");
  return (
    "id" in esphomeNativeSchemas[name]
      ? (esphomeNativeSchemas[name] as { id: number }).id
      : undefined
  ) as Schemas[N] extends { readonly id: infer I } ? I : undefined;
}
const names = new Map<number, EsphomeNativeWireMessageName>();
for (const [name, s] of Object.entries(esphomeNativeSchemas))
  if ("id" in s) names.set(s.id, name as EsphomeNativeWireMessageName);
export function esphomeNativeMessageName(
  id: number,
): EsphomeNativeWireMessageName | undefined {
  return names.get(nativeInteger(id, 0, 65535));
}
/** Dispatch by pinned ID,keeping unknown future IDs opaque and owned. A codec does not authorize requests or infer their device feature availability. */
export function decodeEsphomeNativePacket(
  packet: EsphomeNativePacket,
  options?: EsphomeProtobufLimits,
): EsphomeKnownNativePacket | EsphomeUnknownNativePacket {
  const type = nativeInteger(packet.type, 0, 65535),
    name = names.get(type);
  if (!name) return Object.freeze({ kind: "unknown", type, packet });
  const message = decodeEsphomeProtobuf(name, packet.payload, options);
  return Object.freeze({
    kind: "message",
    name,
    message,
    packet,
  }) as EsphomeKnownNativePacket;
}
function options(input: EsphomeNativeFrameOptions) {
  if (
    !input ||
    typeof input !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(input))
  )
    throw new E("input");
  const d = Object.getOwnPropertyDescriptors(input);
  if (
    Reflect.ownKeys(d).some(
      (k) =>
        typeof k !== "string" ||
        !Object.hasOwn(d[k], "value") ||
        !["format", "maxPayloadBytes", "maxChunkBytes"].includes(k),
    )
  )
    throw new E("input");
  const format = d.format?.value;
  if (format !== "plaintext" && format !== "noise") throw new E("input");
  return {
    format,
    max: nativeInteger(
      d.maxPayloadBytes?.value ?? 65535,
      1,
      format === "noise" ? 65535 : 1048576,
    ),
    chunk: nativeInteger(d.maxChunkBytes?.value ?? 1048576, 1, 8388608),
  };
}
/** One incremental framing cursor. Noise outputs are opaque encrypted/handshake frames;this decoder performs no handshake,crypto,network I/O or protocol fallback. Consume the iterator before its input may be reused. */
export function createEsphomeNativeFrameDecoder<
  const F extends "plaintext" | "noise",
>(input: EsphomeNativeFrameOptions & { readonly format: F }) {
  const o = options(input);
  let buffer = new Uint8Array(0),
    used = 0,
    header = 0,
    length = 0,
    type = 0,
    stage = 0,
    varBytes = 0,
    shift = 0,
    partial = 0,
    active = false,
    closed = false,
    failed = false;
  function reserve(n: number) {
    if (n > o.max + 7) throw new E("capacity");
    if (n > buffer.length) {
      const next = new Uint8Array(
        Math.min(o.max + 7, Math.max(n, buffer.length * 2, 128)),
      );
      next.set(buffer.subarray(0, used));
      buffer = next;
    }
  }
  function append(b: number) {
    reserve(used + 1);
    buffer[used++] = b;
  }
  const reset = () => {
    used = header = length = type = stage = varBytes = shift = partial = 0;
  };
  function emit(): EsphomeNativePacket | EsphomeNoiseFrame {
    const bytes = buffer.slice(0, used),
      payload = bytes.subarray(header);
    const result =
      o.format === "noise"
        ? { format: "noise", bytes, payload }
        : {
            format: "plaintext",
            type,
            bytes,
            payload,
            trailing: bytes.subarray(bytes.length),
          };
    reset();
    return Object.freeze(result) as EsphomeNativePacket | EsphomeNoiseFrame;
  }
  return Object.freeze({
    *push(
      chunk: Uint8Array,
    ): Generator<F extends "noise" ? EsphomeNoiseFrame : EsphomeNativePacket> {
      if (closed || failed || active) throw new E("closed");
      if (!(chunk instanceof Uint8Array)) throw new E("input");
      if (chunk.length > o.chunk) throw new E("capacity");
      active = true;
      try {
        let i = 0;
        while (i < chunk.length && !closed) {
          if (stage === 3) {
            const take = Math.min(length - (used - header), chunk.length - i);
            reserve(used + take);
            buffer.set(chunk.subarray(i, i + take), used);
            used += take;
            i += take;
            if (used - header === length)
              yield emit() as F extends "noise"
                ? EsphomeNoiseFrame
                : EsphomeNativePacket;
            continue;
          }
          const b = chunk[i++];
          append(b);
          if (stage === 0) {
            if (b !== (o.format === "noise" ? 1 : 0)) throw new E("protocol");
            stage = 1;
            continue;
          }
          if (o.format === "noise") {
            if (stage === 1) {
              length = b * 256;
              stage = 2;
            } else {
              length += b;
              if (length > o.max) throw new E("capacity");
              header = used;
              stage = 3;
              if (length === 0)
                yield emit() as F extends "noise"
                  ? EsphomeNoiseFrame
                  : EsphomeNativePacket;
            }
            continue;
          }
          partial += (b & 127) * 2 ** shift;
          varBytes++;
          if (varBytes > 3) throw new E("protocol");
          if (b & 128) {
            if (varBytes === 3) throw new E("protocol");
            shift += 7;
            continue;
          }
          if (stage === 1) {
            if (partial > o.max) throw new E("capacity");
            length = partial;
            stage = 2;
          } else {
            if (partial > 65535) throw new E("protocol");
            type = partial;
            header = used;
            stage = 3;
          }
          partial = shift = varBytes = 0;
          if (stage === 3 && length === 0)
            yield emit() as F extends "noise"
              ? EsphomeNoiseFrame
              : EsphomeNativePacket;
        }
      } catch (e) {
        failed = true;
        buffer = new Uint8Array(0);
        used = 0;
        throw e;
      } finally {
        active = false;
      }
    },
    /** EOF must be at a frame boundary. Partial headers/bodies are protocol failures. */ finish() {
      if (active) throw new E("input");
      if (closed) return;
      closed = true;
      buffer = new Uint8Array(0);
      if (used) {
        used = 0;
        throw new E("protocol");
      }
    },
    /** Discard partial bytes on intentional source cancellation. Idempotent. */ close() {
      closed = true;
      buffer = new Uint8Array(0);
      reset();
    },
    stats() {
      return Object.freeze({
        closed,
        failed,
        pendingBytes: used,
        capacityBytes: buffer.length,
        expectedPayloadBytes: stage === 3 ? length : undefined,
      });
    },
  });
}
function varBytes(v: number) {
  const a: number[] = [];
  do {
    const b = v % 128;
    v = Math.floor(v / 128);
    a.push(b | (v ? 128 : 0));
  } while (v);
  return a;
}
export function encodeEsphomePlaintextPacket(
  type: number,
  payload: Uint8Array,
): Uint8Array {
  nativeInteger(type, 0, 65535);
  if (!(payload instanceof Uint8Array)) throw new E("input");
  if (payload.length > 1048576) throw new E("capacity");
  const header = [0, ...varBytes(payload.length), ...varBytes(type)],
    bytes = new Uint8Array(header.length + payload.length);
  bytes.set(header);
  bytes.set(payload, header.length);
  return bytes;
}
/** Envelope only;payload may be client/server hello,handshake or authenticated ciphertext. No encryption is applied by this helper. */
export function encodeEsphomeNoiseFrame(payload: Uint8Array): Uint8Array {
  if (!(payload instanceof Uint8Array)) throw new E("input");
  if (payload.length > 65535) throw new E("capacity");
  const bytes = new Uint8Array(payload.length + 3);
  bytes[0] = 1;
  new DataView(bytes.buffer).setUint16(1, payload.length, false);
  bytes.set(payload, 3);
  return bytes;
}
/** Encode the body that an authenticated Noise cipher must encrypt. Ciphertext plus its16-byte tag must fit the outer uint16 length,so data max65,515bytes. */
export function encodeEsphomeNoiseData(
  type: number,
  payload: Uint8Array,
): Uint8Array {
  nativeInteger(type, 0, 65535);
  if (!(payload instanceof Uint8Array)) throw new E("input");
  if (payload.length > 65515) throw new E("capacity");
  const bytes = new Uint8Array(payload.length + 4),
    view = new DataView(bytes.buffer);
  view.setUint16(0, type, false);
  view.setUint16(2, payload.length, false);
  bytes.set(payload, 4);
  return bytes;
}
/** Call only after authenticated decryption. Native declared payload length controls dispatch;any trailing native padding is retained separately. This function cannot verify authentication. */
export function decodeEsphomeNoiseData(input: Uint8Array): EsphomeNativePacket {
  if (!(input instanceof Uint8Array)) throw new E("input");
  if (input.length < 4 || input.length > 65519) throw new E("protocol");
  const bytes = new Uint8Array(input),
    view = new DataView(bytes.buffer),
    type = view.getUint16(0, false),
    length = view.getUint16(2, false);
  if (length > bytes.length - 4) throw new E("protocol");
  return Object.freeze({
    format: "noise-data",
    bytes,
    type,
    payload: bytes.subarray(4, 4 + length),
    trailing: bytes.subarray(4 + length),
  });
}
export function encodeEsphomeNativeMessage<N extends EsphomeNativeMessageName>(
  name: N,
  data: EsphomeNativeMessage<N>,
  format: "plaintext" | "noise-data",
  limits?: EsphomeProtobufLimits,
): Uint8Array {
  const id = esphomeNativeMessageId(name);
  if (id === undefined) throw new E("input");
  const payload = encodeEsphomeProtobuf(name, data, limits);
  if (format === "plaintext")
    return encodeEsphomePlaintextPacket(id as number, payload);
  if (format === "noise-data")
    return encodeEsphomeNoiseData(id as number, payload);
  throw new E("input");
}
