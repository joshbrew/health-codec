import {
  IntellivueError as E,
  type IntellivueDataExportFrame,
} from "./types.js";
import { fields, integer } from "./binary.js";
import { assertDecodedIntellivueFrame } from "./codec.js";
export interface IntellivueTransactionOptions {
  /** Default4,max64 outstanding invoke IDs,each scoped by presentation context. */ readonly maxTransactions?: number;
  /** Default64,max256,including the terminal normal result. No silent eviction. */ readonly maxFramesPerTransaction?: number;
  /** Across all retained frames,default1MiB,range16bytes..16MiB. Caller-held completed frames are separate. */ readonly maxBufferedBytes?: number;
  /** Default15s,max300s from the first linked frame;not extended by continuations. */ readonly maxLifetimeMs?: number;
}
export interface IntellivueTransaction {
  readonly kind: "standalone" | "linked";
  /** Full individual packets in receive order,including the final empty result. No attribute merge,rounding,sorting or source-clock alignment. */
  readonly frames: readonly IntellivueDataExportFrame[];
}
export type IntellivueTransactionResult =
  | {
      readonly kind: "pending";
      readonly frame: IntellivueDataExportFrame;
      readonly retainedFrames: number;
      readonly retainedBytes: number;
    }
  | { readonly kind: "complete"; readonly transaction: IntellivueTransaction };
export interface IntellivueTransactionTracker {
  /** Only frames from the canonical decoder in this module runtime. Header mutation,detached raw buffers,sequence drift or expired incomplete work fail closed.
   * nowMs defaults to monotonic performance.now();explicit times must be nondecreasing. No background timer or packet reader is created. */
  push(
    frame: IntellivueDataExportFrame,
    nowMs?: number,
  ): IntellivueTransactionResult;
  /** Explicit idle timeout check. Expiry is a terminal deadline error,not silent stale-data eviction. */
  check(nowMs?: number): void;
  stats(): Readonly<{
    closed: boolean;
    transactions: number;
    frames: number;
    bufferedBytes: number;
  }>;
  /** Finite-capture end check;incomplete transactions throw format. Does not prove live monitor acquisition stopped. */ finish(): void;
  close(): void;
}
type CommandFrame = Extract<
  IntellivueDataExportFrame,
  { kind: "invoke" | "result" | "linked-result" }
>;
function identity(f: CommandFrame) {
  const c = f.command;
  if (c.kind === "opaque") return "";
  const o = c.object,
    action =
      c.kind === "action"
        ? c.actionType
        : c.kind === "event"
          ? c.eventType
          : null;
  return JSON.stringify([c.kind, o.objectClass, o.contextId, o.handle, action]);
}
/** Bounded passive ROLRS/RORS coordination,without hiding or rewriting any native packet. */
export function createIntellivueTransactionTracker(
  input: IntellivueTransactionOptions = {},
): IntellivueTransactionTracker {
  const o = fields(input, [
      "maxTransactions",
      "maxFramesPerTransaction",
      "maxBufferedBytes",
      "maxLifetimeMs",
    ]),
    maxTransactions = integer(o.maxTransactions ?? 4, 1, 64),
    maxFrames = integer(o.maxFramesPerTransaction ?? 64, 2, 256),
    maxBytes = integer(o.maxBufferedBytes ?? 1048576, 16, 16777216),
    lifetime = integer(o.maxLifetimeMs ?? 15000, 1, 300000);
  type Pending = {
    frames: IntellivueDataExportFrame[];
    bytes: number;
    next: number;
    last: boolean;
    commandType: number;
    identity: string;
    started: number;
  };
  const pending = new Map<string, Pending>();
  let closed = false,
    bufferedBytes = 0,
    frames = 0,
    lastTime = -Infinity;
  const close = () => {
    closed = true;
    pending.clear();
    bufferedBytes = 0;
    frames = 0;
  };
  const fail = (code: "format" | "capacity" | "deadline"): never => {
    close();
    throw new E(code);
  };
  const check = (nowMs = performance.now()) => {
    if (closed) throw new E("closed");
    if (!Number.isFinite(nowMs) || nowMs < 0 || nowMs < lastTime)
      fail("format");
    lastTime = nowMs;
    for (const p of pending.values())
      if (nowMs - p.started >= lifetime) fail("deadline");
  };
  const admit = (p: Pending, f: IntellivueDataExportFrame) => {
    if (p.frames.length >= maxFrames || bufferedBytes + f.raw.length > maxBytes)
      fail("capacity");
    p.frames.push(f);
    p.bytes += f.raw.length;
    bufferedBytes += f.raw.length;
    frames++;
  };
  return Object.freeze({
    close,
    check,
    stats: () =>
      Object.freeze({
        closed,
        transactions: pending.size,
        frames,
        bufferedBytes,
      }),
    finish() {
      if (closed) throw new E("closed");
      const incomplete = pending.size !== 0;
      close();
      if (incomplete) throw new E("format");
    },
    push(frame: IntellivueDataExportFrame, nowMs?: number) {
      check(nowMs);
      try {
        assertDecodedIntellivueFrame(frame);
        if (
          frame.kind !== "result" &&
          frame.kind !== "linked-result" &&
          frame.kind !== "error"
        )
          return Object.freeze({
            kind: "complete",
            transaction: Object.freeze({
              kind: "standalone",
              frames: Object.freeze([frame]),
            }),
          });
        const key = JSON.stringify([frame.contextId, frame.invokeId]),
          p = pending.get(key);
        if (frame.kind === "error") {
          if (p) fail("format");
          return Object.freeze({
            kind: "complete",
            transaction: Object.freeze({
              kind: "standalone",
              frames: Object.freeze([frame]),
            }),
          });
        }
        if (frame.kind === "result") {
          if (!p)
            return Object.freeze({
              kind: "complete",
              transaction: Object.freeze({
                kind: "standalone",
                frames: Object.freeze([frame]),
              }),
            });
          if (
            !p.last ||
            p.commandType !== frame.commandType ||
            p.identity !== identity(frame)
          )
            fail("format");
          for (const retained of p.frames)
            assertDecodedIntellivueFrame(retained);
          admit(p, frame);
          pending.delete(key);
          bufferedBytes -= p.bytes;
          frames -= p.frames.length;
          return Object.freeze({
            kind: "complete",
            transaction: Object.freeze({
              kind: "linked",
              frames: Object.freeze(p.frames),
            }),
          });
        }
        const { state, count } = frame.linked;
        if (![1, 2, 3].includes(state) || count === 0) fail("format");
        let active = p;
        if (!active) {
          if (count !== 1 || (state !== 1 && state !== 3)) fail("format");
          if (pending.size >= maxTransactions) fail("capacity");
          active = {
            frames: [],
            bytes: 0,
            next: 1,
            last: false,
            commandType: frame.commandType,
            identity: identity(frame),
            started: lastTime,
          };
          pending.set(key, active);
        } else if (
          active.last ||
          state === 1 ||
          count !== active.next ||
          active.commandType !== frame.commandType ||
          active.identity !== identity(frame)
        )
          fail("format");
        admit(active, frame);
        active.last = state === 3;
        active.next = count + 1;
        return Object.freeze({
          kind: "pending",
          frame,
          retainedFrames: active.frames.length,
          retainedBytes: active.bytes,
        });
      } catch (e) {
        close();
        throw e;
      }
    },
  });
}
