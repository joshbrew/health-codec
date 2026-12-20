import {
  AstmError,
  type AstmApplicationLimits,
  type AstmFrame,
  type AstmMessage,
} from "./types.js";
import { createAstmMessageDecoder } from "./application.js";
import {
  connectAstmStream,
  type AstmStreamOptions,
  type AstmPort,
  type AstmFrameBatch,
  type AstmCloseReport,
  type AstmStreamStats,
} from "./client.js";
import type { SourceIdentity } from "../../core/index.js";
function bounded(n: number, min: number, max: number) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new AstmError("input");
  return n;
}
export type AstmMessageStreamOptions<P extends AstmPort = AstmPort> =
  AstmStreamOptions<P> &
    AstmApplicationLimits & {
      /** Default4096,max65536 native frame references for one message. */ readonly maxMessageFrames?: number;
      /** Default8MiB,max32MiB of retained complete native frames, including framing and neighboring message bytes. */ readonly maxNativeFrameBytes?: number;
    };
export interface AstmMessageBatch {
  readonly source: SourceIdentity;
  readonly message: AstmMessage;
  readonly rawMessage: AstmMessage;
  /** Complete original frames contributing to this message. A shared frame can also contain neighboring messages; not a patient-filtered export. */ readonly frames: readonly AstmFrame[];
  /** Host receipt of the native frame containing the L-record CR; not a result/acquisition/UTC timestamp. */ readonly receivedTimeMs: number;
  /** Host decoder event index,including controls/retries;not a device sequence or clock. */
  readonly wireEventIndex: number;
  readonly diagnostics: AstmStreamStats;
}
export interface AstmMessageCloseReport extends AstmCloseReport {
  /** Separate from transport partialBytes; application record/message bytes plus any accepted-frame suffix. */ readonly applicationPartialBytes: number;
}
export interface AstmMessageConnection<P extends AstmPort = AstmPort> {
  readonly api: { readonly port: () => P };
  readonly closed: boolean;
  /** Exactly one complete H-through-L application message; ENQ/EOT/ETX are not application completion. */ read(): Promise<AstmMessageBatch>;
  stats(): {
    readonly transport: AstmStreamStats;
    readonly application: ReturnType<
      ReturnType<typeof createAstmMessageDecoder>["stats"]
    >;
  };
  close(): Promise<AstmMessageCloseReport>;
}
/** Bounded receive-only ASTM H-through-L application reader. Receiver mode writes only explicit frame-level ACK/NAK;passive-tap mode never writes.
 * No background reads, sender, worklist/query execution, patient routing or inferred numeric/time normalization.
 */
export async function connectAstmMessages<P extends AstmPort = AstmPort>(
  input: AstmMessageStreamOptions<P>,
): Promise<AstmMessageConnection<P>> {
  const options = { ...input },
    application = createAstmMessageDecoder(options),
    maxFrames = bounded(options.maxMessageFrames ?? 4096, 1, 65536),
    maxNative = bounded(
      options.maxNativeFrameBytes ?? 8 * 1024 ** 2,
      8,
      32 * 1024 ** 2,
    ),
    timeout = bounded(options.timeoutMs ?? 15000, 1, 300000);
  const transport = await connectAstmStream(options);
  let active: AstmFrameBatch | undefined,
    offset = 0,
    busy = false,
    terminal: AstmError | undefined,
    closing: Promise<AstmMessageCloseReport> | undefined,
    frames: AstmFrame[] = [],
    retained = 0;
  const check = () => {
    if (transport.closed || options.signal?.aborted)
      throw (
        terminal ??
        new AstmError(options.signal?.aborted ? "aborted" : "closed")
      );
  };
  function close(): Promise<AstmMessageCloseReport> {
    if (closing) return closing;
    options.signal?.removeEventListener("abort", aborted);
    const applicationPartialBytes =
      application.stats().pendingMessageBytes +
      (active ? active.frame.text.length - offset : 0);
    application.close();
    active = undefined;
    frames = [];
    retained = 0;
    closing = Promise.resolve()
      .then(() => transport.close())
      .then((report) => Object.freeze({ ...report, applicationPartialBytes }));
    return closing;
  }
  const aborted = () => {
    terminal ??= new AstmError("aborted");
    void close();
  };
  options.signal?.addEventListener("abort", aborted, { once: true });
  if (options.signal?.aborted) {
    terminal = new AstmError("aborted");
    const closeResult = await close();
    Object.defineProperty(terminal, "closeResult", { value: closeResult });
    throw terminal;
  }
  return Object.freeze({
    api: transport.api,
    get closed() {
      return transport.closed;
    },
    close,
    stats: () => ({
      transport: transport.stats(),
      application: application.stats(),
    }),
    async read() {
      check();
      if (busy) throw new AstmError("busy");
      busy = true;
      const deadline = performance.now() + timeout,
        timer = setTimeout(() => {
          terminal = new AstmError("deadline");
          void close();
        }, timeout);
      let iterations = 0;
      try {
        for (;;) {
          check();
          if (performance.now() >= deadline) throw new AstmError("deadline");
          if (++iterations % 128 === 0) {
            await new Promise<void>((resolve) => setTimeout(resolve, 0));
            check();
          }
          if (!active || offset === active.frame.text.length) {
            active = await transport.readFrame();
            offset = 0;
            check();
          }
          if (frames.at(-1) !== active.frame) {
            retained += active.frame.raw.length;
            frames.push(active.frame);
            if (frames.length > maxFrames || retained > maxNative)
              throw new AstmError("capacity");
          }
          let message: AstmMessage | undefined;
          offset += application.feed(
            active.frame.text.subarray(offset),
            (value) => {
              message = value;
              return false;
            },
          );
          if (message) {
            const value = message as AstmMessage,
              result = {
                source: active.source,
                message: value,
                rawMessage: value,
                // A frame can retain the next message's suffix. Never expose that
                // private frame storage through a previously delivered report.
                frames: frames.map((frame) => ({
                  ...frame,
                  raw: Uint8Array.from(frame.raw),
                  text: Uint8Array.from(frame.text),
                })),
                receivedTimeMs: active.receivedTimeMs,
                wireEventIndex: active.wireEventIndex,
                diagnostics: transport.stats(),
              };
            frames = [];
            retained = 0;
            return result;
          }
        }
      } catch (e) {
        const error =
          terminal ?? (e instanceof AstmError ? e : new AstmError("transport"));
        terminal = error;
        await close();
        throw error;
      } finally {
        clearTimeout(timer);
        busy = false;
      }
    },
  });
}
