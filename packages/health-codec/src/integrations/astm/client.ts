import { createSource, type SourceIdentity } from "../../core/index.js";
import { BytePortError } from "../../local/ports.js";
import {
  AstmError,
  type AstmFrame,
  type AstmWireEvent,
  type AstmLinkStats,
} from "./types.js";
import {
  createAstmWireDecoder,
  createAstmReceiver,
  decodeAstmFrame,
  astmInteger,
} from "./codec.js";
export interface AstmPort {
  readonly ready: Promise<void>;
  readonly closed: boolean;
  read(): Promise<{
    readonly bytes: Uint8Array;
    readonly receivedTimeMs: number;
  }>;
  /** Required only in explicit receiver mode; this client sends ACK/NAK only. */ readonly write?: (
    bytes: Uint8Array,
  ) => Promise<void>;
  close(): Promise<{ readonly forced: boolean }>;
}
export interface AstmProtocolContext {
  readonly signal: AbortSignal;
  readonly receivedTimeMs: number;
  readonly source: SourceIdentity;
}
interface AstmBaseOptions<P extends AstmPort> {
  readonly source: SourceIdentity;
  readonly openPort: (signal: AbortSignal) => P | Promise<P>;
  readonly signal?: AbortSignal;
  /** Library whole-operation deadline; site/device protocol timing must be configured separately. Default15s,max5min. */ readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
  readonly maxChunkBytes?: number;
  readonly maxFrameTextBytes?: number;
  /** Default6,max256 invalid/rejected events per frame read. */ readonly maxRejectedEvents?: number;
  /** Optional host-owned journal; complete copied incoming events, including duplicates, controls and rejected bytes. No file is created implicitly. */ readonly onProtocol?: (
    event: AstmWireEvent,
    context: AstmProtocolContext,
  ) => void | Promise<void>;
}
export type AstmStreamOptions<P extends AstmPort = AstmPort> =
  AstmBaseOptions<P> &
    (
      | {
          readonly mode: "passive-tap";
          readonly acceptFrame?: never;
          readonly allowSession?: never;
        }
      | {
          readonly mode: "receiver";
          /** Explicit frame-level acceptance policy, called before advancing sequence or ACK. true does not by itself mean durable/clinical acceptance. */ readonly acceptFrame: (
            frame: AstmFrame,
            context: AstmProtocolContext,
          ) => boolean | Promise<boolean>;
          /** Optional host capacity policy for ENQ;false sends NAK. Called only during a demanded read. */ readonly allowSession?: () => boolean;
        }
    );
export interface AstmFrameBatch {
  readonly source: SourceIdentity;
  readonly frame: AstmFrame;
  readonly receivedTimeMs: number;
  /** Host decoder event index,including controls/retries;not a device sequence or clock. */
  readonly wireEventIndex: number;
}
export interface AstmCloseReport {
  readonly forced: boolean;
  readonly portClosed: boolean;
  readonly partialBytes: number;
  readonly nativeAcquisitionStopped: false;
}
export interface AstmStreamStats {
  readonly wire: ReturnType<ReturnType<typeof createAstmWireDecoder>["stats"]>;
  readonly link: AstmLinkStats;
  readonly policyRejections: number;
  readonly repliesSent: number;
}
export interface AstmStream<P extends AstmPort = AstmPort> {
  /** Exact owned host port; no second reader or automatic native calls. */
  readonly api: { readonly port: () => P };
  readonly closed: boolean;
  readFrame(): Promise<AstmFrameBatch>;
  stats(): AstmStreamStats;
  close(): Promise<AstmCloseReport>;
}
const leases = new WeakSet<object>();
// Native host state is evidence,not a reason to leave the cleanup promise unsettled.
const isPortClosed = (port: AstmPort | undefined) => {
  try {
    return port?.closed === true;
  } catch {
    return false;
  }
};
const normalized = (e: unknown) =>
  e instanceof AstmError
    ? e
    : e instanceof BytePortError
      ? new AstmError(e.code)
      : new AstmError("transport");
const copied = (event: AstmWireEvent): AstmWireEvent =>
  event.kind === "frame"
    ? decodeAstmFrame(event.raw, 64000)
    : { ...event, raw: event.raw.slice() };
/** One owned byte source and one demanded read. No background drain, reconnect, sender/orders, socket scan or runtime installation.
 * Receiver ACK/NAK is opt-in. Read/stream consumers must advance within the site's protocol response budget; idle pauses may cause peer retry/timeout.
 */
export async function connectAstmStream<P extends AstmPort = AstmPort>(
  input: AstmStreamOptions<P>,
): Promise<AstmStream<P>> {
  const options = { ...input },
    source = createSource(options.source),
    wire = createAstmWireDecoder({
      maxFrameTextBytes: options.maxFrameTextBytes,
    }),
    link = createAstmReceiver();
  const timeout = astmInteger(options.timeoutMs ?? 15000, 1, 300000),
    closeTimeout = astmInteger(options.closeTimeoutMs ?? 2000, 1, 30000),
    maxChunk = astmInteger(options.maxChunkBytes ?? 65536, 8, 1048576),
    maxRejected = astmInteger(options.maxRejectedEvents ?? 6, 1, 256);
  if (
    !["receiver", "passive-tap"].includes(options.mode) ||
    typeof options.openPort !== "function" ||
    (options.mode === "receiver" &&
      typeof options.acceptFrame !== "function") ||
    (options.mode === "passive-tap" &&
      (options.acceptFrame !== undefined ||
        options.allowSession !== undefined)) ||
    (options.onProtocol !== undefined &&
      typeof options.onProtocol !== "function") ||
    (options.mode === "receiver" &&
      options.allowSession !== undefined &&
      typeof options.allowSession !== "function")
  )
    throw new AstmError("input");
  let port: P | undefined,
    closed = false,
    busy = false,
    terminal: AstmError | undefined,
    closing: Promise<AstmCloseReport> | undefined,
    pending = new Uint8Array(0),
    offset = 0,
    receipt = 0,
    eventIndex = 0,
    policyRejections = 0,
    repliesSent = 0;
  const life = new AbortController(),
    inFlight = new Set<Promise<unknown>>(),
    cancels = new Set<(e: AstmError) => void>();
  const check = () => {
    if (closed || options.signal?.aborted)
      throw (
        terminal ??
        new AstmError(options.signal?.aborted ? "aborted" : "closed")
      );
  };
  const track = <T>(p: Promise<T>) => {
    inFlight.add(p);
    void p.finally(() => inFlight.delete(p)).catch(() => {});
    return p;
  };
  function bound<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      try {
        check();
      } catch (e) {
        reject(e);
        return;
      }
      let done = false;
      const finish = (e?: AstmError, value?: T) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          cancels.delete(cancel);
          e ? reject(e) : resolve(value as T);
        },
        cancel = (e: AstmError) => finish(e),
        timer = setTimeout(() => {
          terminal = new AstmError("deadline");
          finish(terminal);
          void close();
        }, timeout);
      cancels.add(cancel);
      Promise.resolve()
        .then(() => {
          check();
          return fn();
        })
        .then(
          (v) => finish(undefined, v),
          (e) => finish(normalized(e)),
        );
    });
  }
  function close(): Promise<AstmCloseReport> {
    if (closing) return closing;
    closed = true;
    options.signal?.removeEventListener("abort", aborted);
    const partialBytes = pending.length - offset + wire.stats().pendingBytes;
    pending = new Uint8Array(0);
    offset = 0;
    wire.close();
    link.close();
    for (const cancel of [...cancels])
      cancel(terminal ?? new AstmError("closed"));
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (forced: boolean) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve(
            Object.freeze({
              forced,
              portClosed: isPortClosed(port),
              partialBytes,
              nativeAcquisitionStopped: false,
            }),
          );
        },
        timer = setTimeout(() => finish(true), closeTimeout);
      if (!port) {
        finish(true);
        return;
      }
      const candidate = port;
      Promise.resolve()
        .then(async () => {
          const r = await candidate.close();
          await Promise.allSettled([...inFlight]);
          const forced =
            r && typeof r === "object"
              ? Object.getOwnPropertyDescriptor(r, "forced")
              : undefined;
          const clean =
            !!forced &&
            "value" in forced &&
            forced.value === false &&
            isPortClosed(candidate);
          if (clean && !done) leases.delete(candidate);
          return clean;
        })
        .then(
          (clean) => finish(!clean),
          () => finish(true),
        );
    });
    life.abort();
    return closing;
  }
  const aborted = () => {
    terminal = new AstmError("aborted");
    void close();
  };
  options.signal?.addEventListener("abort", aborted, { once: true });
  try {
    await bound(async () => {
      const candidate = await options.openPort(life.signal);
      if (
        !candidate ||
        candidate.closed ||
        leases.has(candidate) ||
        typeof candidate.read !== "function" ||
        typeof candidate.close !== "function" ||
        (options.mode === "receiver" &&
          typeof candidate.write !== "function") ||
        !candidate.ready ||
        typeof candidate.ready.then !== "function"
      )
        throw new AstmError("ownership");
      leases.add(candidate);
      void Promise.resolve(candidate.ready).catch(() => {});
      if (closed) {
        // Startup already returned an unconfirmed receipt. Retire the late source,
        // but never release that identity or revise the delivered receipt afterward.
        void candidate.close().catch(() => {});
        throw terminal ?? new AstmError("closed");
      }
      port = candidate;
      await track(candidate.ready);
      check();
    });
  } catch (e) {
    terminal = normalized(e);
    const closeResult = await close();
    if (
      Object.isExtensible(terminal) &&
      !Object.hasOwn(terminal, "closeResult")
    )
      Object.defineProperty(terminal, "closeResult", { value: closeResult });
    throw terminal;
  }
  return Object.freeze({
    api: Object.freeze({
      port: () => {
        if (!port) throw new AstmError("closed");
        return port;
      },
    }),
    get closed() {
      return closed;
    },
    close,
    stats: () => ({
      wire: wire.stats(),
      link: link.stats(),
      policyRejections,
      repliesSent,
    }),
    async readFrame() {
      check();
      if (busy) throw new AstmError("busy");
      busy = true;
      const deadline = performance.now() + timeout;
      let count = 0,
        rejected = 0;
      try {
        return await bound(async () => {
          for (;;) {
            check();
            if (performance.now() >= deadline) throw new AstmError("deadline");
            if (++count % 128 === 0) {
              await new Promise<void>((r) => setTimeout(r, 0));
              check();
            }
            if (offset === pending.length) {
              const part = await track(
                Promise.resolve().then(() => {
                  check();
                  return port!.read();
                }),
              );
              check();
              if (
                !part ||
                !(part.bytes instanceof Uint8Array) ||
                !(part.bytes.buffer instanceof ArrayBuffer) ||
                !part.bytes.length ||
                part.bytes.length > maxChunk ||
                !Number.isFinite(part.receivedTimeMs)
              )
                throw new AstmError("capacity");
              pending = part.bytes.slice();
              offset = 0;
              receipt = part.receivedTimeMs;
            }
            let event: AstmWireEvent | undefined;
            offset += wire.feed(pending.subarray(offset), (value) => {
              event = value;
              return false;
            });
            if (!event) continue;
            const current = event as AstmWireEvent,
              wireEventIndex = eventIndex++,
              context = {
                signal: life.signal,
                receivedTimeMs: receipt,
                source,
              };
            if (options.onProtocol) {
              await track(
                Promise.resolve().then(() =>
                  options.onProtocol!(copied(current), context),
                ),
              );
              check();
            }
            let action;
            if (
              options.mode === "receiver" &&
              current.kind === "frame" &&
              link.stats().active &&
              current.sequence === link.stats().expectedSequence
            ) {
              const accepted = await track(
                Promise.resolve().then(() =>
                  options.acceptFrame(
                    decodeAstmFrame(current.raw, 64000),
                    context,
                  ),
                ),
              );
              check();
              if (typeof accepted !== "boolean") throw new AstmError("input");
              if (!accepted) {
                policyRejections++;
                action = link.receive({
                  kind: "invalid",
                  code: "format",
                  raw: current.raw,
                });
              } else action = link.receive(current);
            } else {
              const allow =
                options.mode === "receiver" &&
                current.kind === "control" &&
                current.name === "enquiry" &&
                options.allowSession
                  ? options.allowSession()
                  : true;
              if (typeof allow !== "boolean") throw new AstmError("input");
              action = link.receive(current, { allowSession: allow });
            }
            if (options.mode === "receiver" && action.reply) {
              await track(
                Promise.resolve().then(() => {
                  check();
                  return port!.write!(action.reply!);
                }),
              );
              check();
              repliesSent++;
            }
            if (action.kind === "reject" || current.kind === "invalid") {
              if (++rejected >= maxRejected) throw new AstmError("format");
            }
            if (action.frame)
              return {
                source,
                frame: action.frame,
                receivedTimeMs: receipt,
                wireEventIndex,
              };
          }
        });
      } catch (e) {
        const error = normalized(e);
        terminal = error;
        await close();
        throw error;
      } finally {
        busy = false;
      }
    },
  });
}
