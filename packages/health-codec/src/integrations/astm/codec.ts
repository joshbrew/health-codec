import {
  AstmError,
  type AstmFrame,
  type AstmSequence,
  type AstmWireEvent,
  type AstmControlName,
  type AstmReceiverAction,
  type AstmLinkStats,
} from "./types.js";
export const astmControls = Object.freeze({
  STX: 2,
  ETX: 3,
  EOT: 4,
  ENQ: 5,
  ACK: 6,
  LF: 10,
  CR: 13,
  NAK: 21,
  ETB: 23,
});
export function astmInteger(n: number, min: number, max: number) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new AstmError("input");
  return n;
}
export function astmBytes(bytes: Uint8Array, max = 1048576) {
  if (
    !(bytes instanceof Uint8Array) ||
    !(bytes.buffer instanceof ArrayBuffer) ||
    bytes.length > max
  )
    throw new AstmError("input");
}
const restricted = new Set([
  0, 1, 2, 3, 4, 5, 6, 10, 16, 17, 18, 19, 20, 21, 22, 23,
]);
const hex = (n: number) =>
  n >= 48 && n <= 57
    ? n - 48
    : n >= 65 && n <= 70
      ? n - 55
      : n >= 97 && n <= 102
        ? n - 87
        : -1;
/** External boundary encoder, not an analyzer command/order API. maxFrameTextBytes is an explicit text-byte budget, excludes7 framing bytes. */
export function encodeAstmFrame(
  sequence: AstmSequence,
  text: Uint8Array,
  ending: "intermediate" | "final" = "final",
  maxFrameTextBytes = 240,
): Uint8Array {
  astmInteger(sequence, 0, 7);
  astmInteger(maxFrameTextBytes, 1, 64000);
  astmBytes(text, maxFrameTextBytes);
  if (
    !text.length ||
    !["intermediate", "final"].includes(ending) ||
    text.some((n) => restricted.has(n))
  )
    throw new AstmError("format");
  const raw = new Uint8Array(text.length + 7);
  raw[0] = 2;
  raw[1] = 48 + sequence;
  raw.set(text, 2);
  raw[text.length + 2] = ending === "final" ? 3 : 23;
  let sum = 0;
  for (let i = 1; i < raw.length - 4; i++) sum = (sum + raw[i]) & 255;
  const digits = sum.toString(16).toUpperCase().padStart(2, "0");
  raw[raw.length - 4] = digits.charCodeAt(0);
  raw[raw.length - 3] = digits.charCodeAt(1);
  raw[raw.length - 2] = 13;
  raw[raw.length - 1] = 10;
  return raw;
}
/** Verifies all delimiters, text restrictions, sequence digit and checksum; retains exact source bytes. */
export function decodeAstmFrame(
  input: Uint8Array,
  maxFrameTextBytes = 240,
): AstmFrame {
  astmInteger(maxFrameTextBytes, 1, 64000);
  astmBytes(input, maxFrameTextBytes + 7);
  const n = input.length;
  if (
    n < 8 ||
    input[0] !== 2 ||
    input[1] < 48 ||
    input[1] > 55 ||
    ![3, 23].includes(input[n - 5]) ||
    input[n - 2] !== 13 ||
    input[n - 1] !== 10
  )
    throw new AstmError("format");
  if (input.subarray(2, n - 5).some((v) => restricted.has(v)))
    throw new AstmError("format");
  const high = hex(input[n - 4]),
    low = hex(input[n - 3]);
  if (high < 0 || low < 0) throw new AstmError("format");
  let sum = 0;
  for (let i = 1; i < n - 4; i++) sum = (sum + input[i]) & 255;
  if (sum !== high * 16 + low) throw new AstmError("checksum");
  const raw = input.slice();
  return {
    kind: "frame",
    sequence: (raw[1] - 48) as AstmSequence,
    ending: raw[n - 5] === 3 ? "final" : "intermediate",
    checksum: sum,
    raw,
    text: raw.subarray(2, n - 5),
  };
}
const names = new Map<number, AstmControlName>([
  [5, "enquiry"],
  [6, "acknowledgement"],
  [21, "negative-acknowledgement"],
  [4, "end-of-transmission"],
]);
/** At most maxFrameTextBytes+7 assembly bytes. No unbounded delimiter search, queues, timers or charset guesses.
 * false stops after an event; return value is consumed input bytes. A new STX interrupts an incomplete frame visibly.
 */
export function createAstmWireDecoder(
  options: { readonly maxFrameTextBytes?: number } = {},
) {
  const max = astmInteger(options.maxFrameTextBytes ?? 240, 1, 64000);
  let buffer: Uint8Array = new Uint8Array(max + 7),
    used = 0,
    trailer = 0,
    feeding = false,
    terminal: AstmError | undefined,
    receivedBytes = 0,
    frames = 0,
    invalidFrames = 0,
    controls = 0;
  return Object.freeze({
    stats: () => ({
      receivedBytes,
      frames,
      invalidFrames,
      controls,
      pendingBytes: used,
      /** Allocated framing storage;zero after close. Not total report/native heap. */
      capacityBytes: buffer.byteLength,
    }),
    close() {
      terminal = new AstmError("closed");
      buffer.fill(0);
      buffer = new Uint8Array(0);
      used = 0;
      trailer = 0;
    },
    feed(
      input: Uint8Array,
      emit: (event: AstmWireEvent) => boolean | void,
    ): number {
      astmBytes(input);
      if (typeof emit !== "function") throw new AstmError("input");
      if (terminal) throw terminal;
      if (feeding) throw new AstmError("busy");
      feeding = true;
      try {
        for (let i = 0; i < input.length; i++) {
          const byte = input[i];
          if (used && byte === 2 && trailer === 0) {
            const raw = buffer.slice(0, used);
            used = 1;
            buffer[0] = 2;
            receivedBytes++;
            invalidFrames++;
            if (emit({ kind: "invalid", code: "format", raw }) === false)
              return i + 1;
            continue;
          }
          receivedBytes++;
          if (!used) {
            if (byte === 2) {
              buffer[used++] = byte;
              continue;
            }
            const name = names.get(byte);
            if (name) {
              controls++;
              if (
                emit({ kind: "control", name, raw: Uint8Array.of(byte) }) ===
                false
              )
                return i + 1;
            } else {
              invalidFrames++;
              if (
                emit({
                  kind: "invalid",
                  code: "format",
                  raw: Uint8Array.of(byte),
                }) === false
              )
                return i + 1;
            }
            continue;
          }
          if (used >= buffer.length) {
            terminal = new AstmError("capacity");
            throw terminal;
          }
          buffer[used++] = byte;
          if (trailer) {
            if (--trailer) continue;
            const raw = buffer.slice(0, used);
            used = 0;
            let event: AstmWireEvent;
            try {
              event = decodeAstmFrame(raw, max);
              frames++;
            } catch (e) {
              invalidFrames++;
              event = {
                kind: "invalid",
                code:
                  e instanceof AstmError && e.code === "checksum"
                    ? "checksum"
                    : "format",
                raw,
              };
            }
            if (emit(event) === false) return i + 1;
          } else if (used > 2 && (byte === 3 || byte === 23)) trailer = 4;
          else if (used > max + 2) {
            terminal = new AstmError("capacity");
            throw terminal;
          }
        }
        return input.length;
      } finally {
        feeding = false;
      }
    },
  });
}
/** Receive-side stop-and-wait state machine. Produces reply bytes; never writes, starts a sender, sends orders, or claims durability.
 * Sequence restarts at1 after ENQ/EOT, independently of application H/L boundaries. Exact prior-frame duplicates are ACKed without replay.
 */
export function createAstmReceiver() {
  let active = false,
    closed = false,
    expectedSequence: AstmSequence = 1,
    previous: Uint8Array | undefined,
    sessions = 0,
    released = 0,
    acceptedFrames = 0,
    duplicateFrames = 0,
    rejectedFrames = 0;
  const stats = (): AstmLinkStats => ({
    active,
    expectedSequence,
    sessions,
    released,
    acceptedFrames,
    duplicateFrames,
    rejectedFrames,
  });
  return Object.freeze({
    stats,
    close() {
      closed = true;
      active = false;
      previous?.fill(0);
      previous = undefined;
    },
    receive(
      event: AstmWireEvent,
      options: { readonly allowSession?: boolean } = {},
    ): AstmReceiverAction {
      if (closed) throw new AstmError("closed");
      if (
        !event ||
        !["frame", "control", "invalid"].includes(event.kind) ||
        (options.allowSession !== undefined &&
          typeof options.allowSession !== "boolean")
      )
        throw new AstmError("input");
      astmBytes(event.raw, 64007);
      if (
        (event.kind === "control" &&
          (event.raw.length !== 1 || names.get(event.raw[0]) !== event.name)) ||
        (event.kind === "invalid" &&
          !["format", "checksum"].includes(event.code))
      )
        throw new AstmError("input");
      if (event.kind === "control") {
        if (event.name === "enquiry") {
          if (active || options.allowSession === false)
            return { kind: "deny", reply: Uint8Array.of(21) };
          active = true;
          expectedSequence = 1;
          previous = undefined;
          sessions++;
          return { kind: "grant", reply: Uint8Array.of(6) };
        }
        if (event.name === "end-of-transmission") {
          active = false;
          expectedSequence = 1;
          previous = undefined;
          released++;
          return { kind: "release", reply: undefined };
        }
        return { kind: "ignore", reply: undefined };
      }
      if (!active) return { kind: "ignore", reply: undefined };
      if (event.kind === "invalid") {
        rejectedFrames++;
        return { kind: "reject", reply: Uint8Array.of(21) };
      }
      const frame = decodeAstmFrame(event.raw, 64000);
      if (frame.sequence !== expectedSequence) {
        if (
          previous &&
          previous.length === frame.raw.length &&
          previous.every((v, i) => v === frame.raw[i])
        ) {
          duplicateFrames++;
          return { kind: "duplicate", reply: Uint8Array.of(6) };
        }
        rejectedFrames++;
        return { kind: "reject", reply: Uint8Array.of(21) };
      }
      previous = frame.raw.slice();
      expectedSequence = ((frame.sequence + 1) % 8) as AstmSequence;
      acceptedFrames++;
      return { kind: "accept", reply: Uint8Array.of(6), frame };
    },
  });
}
