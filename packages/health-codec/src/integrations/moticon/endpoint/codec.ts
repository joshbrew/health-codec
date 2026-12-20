import {
  MoticonEndpointError as E,
  type MoticonEndpointDecoderOptions,
  type MoticonEndpointDecoder,
  type MoticonEndpointFrame,
} from "./types.js";
export function endpointFields(
  input: unknown,
  keys: readonly string[],
): Record<string, unknown> {
  if (
    !input ||
    typeof input !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(input))
  )
    throw new E("input");
  const out: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key)!;
    if (
      typeof key !== "string" ||
      !keys.includes(key) ||
      !d.enumerable ||
      !("value" in d)
    )
      throw new E("input");
    if (d.value !== undefined) out[key] = d.value;
  }
  return out;
}
export function endpointLimits(input: MoticonEndpointDecoderOptions) {
  const o = endpointFields(input, ["profile", "maxMessageBytes"]),
    max = o.maxMessageBytes === undefined ? 65535 : o.maxMessageBytes;
  if (
    o.profile !== "opengo-guide-3.4-u16be" ||
    !Number.isSafeInteger(max) ||
    (max as number) < 0 ||
    (max as number) > 65535
  )
    throw new E("input");
  return Object.freeze({
    profile: "opengo-guide-3.4-u16be" as const,
    maxMessageBytes: max as number,
  });
}
/** Independent exact u16BE framing only. Empty payloads and every metadata/control
 * envelope are preserved. No protobuf interpretation,resynchronization or writes. */
export function createMoticonEndpointDecoder(
  input: MoticonEndpointDecoderOptions,
): MoticonEndpointDecoder {
  const o = endpointLimits(input);
  let workspace: Uint8Array | undefined = new Uint8Array(o.maxMessageBytes + 2),
    pending = 0,
    expected = 2,
    messages = 0,
    consumedBytes = 0,
    closed = false,
    busy = false;
  const close = () => {
    closed = true;
    workspace = undefined;
    pending = 0;
    expected = 2;
  };
  const check = () => {
    if (closed) throw new E("closed");
  };
  const stats = () =>
    Object.freeze({
      closed,
      messages,
      consumedBytes,
      pendingBytes: pending,
      declaredLength: pending >= 2 ? expected - 2 : null,
      workspaceBytes: workspace?.length ?? 0,
    });
  return Object.freeze({
    stats,
    close,
    finish() {
      check();
      const incomplete = pending !== 0;
      close();
      if (incomplete) throw new E("format");
    },
    feed(
      bytes: Uint8Array,
      emit: (frame: MoticonEndpointFrame) => boolean | void,
    ) {
      check();
      if (busy) throw new E("busy");
      if (
        !(bytes instanceof Uint8Array) ||
        !(bytes.buffer instanceof ArrayBuffer) ||
        bytes.buffer.byteLength > 1048576 ||
        bytes.length > 1048576 ||
        typeof emit !== "function"
      )
        throw new E("input");
      busy = true;
      let at = 0;
      try {
        while (at < bytes.length) {
          const n = Math.min(expected - pending, bytes.length - at);
          workspace!.set(bytes.subarray(at, at + n), pending);
          pending += n;
          at += n;
          consumedBytes += n;
          if (!Number.isSafeInteger(consumedBytes)) throw new E("sequence");
          if (pending < expected) continue;
          if (expected === 2) {
            const length = workspace![0] * 256 + workspace![1];
            if (length > o.maxMessageBytes) throw new E("capacity");
            expected = length + 2;
            if (pending < expected) continue;
          }
          if (!Number.isSafeInteger(messages + 1)) throw new E("sequence");
          const raw = workspace!.slice(0, expected),
            frame: MoticonEndpointFrame = Object.freeze({
              profile: o.profile,
              length: expected - 2,
              raw,
              payload: raw.subarray(2),
            });
          messages++;
          pending = 0;
          expected = 2;
          if (emit(frame) === false) return at;
          check();
        }
        return at;
      } catch (e) {
        close();
        throw e;
      } finally {
        busy = false;
      }
    },
  });
}
