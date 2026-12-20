import { createSource } from "../../core/index.js";
import { BytePortError } from "../../local/ports.js";
import {
  createGazepointDecoder,
  encodeGazepointCommand,
  gazepointReply,
  gazeInteger,
} from "./codec.js";
import {
  GazepointError,
  type GazepointOptions,
  type GazepointConnection,
  type GazepointPort,
  type GazepointCloseReport,
  type GazepointBatch,
  type GazepointGetMap,
  type GazepointSetMap,
  type GazepointReply,
  type GazepointMessage,
} from "./types.js";
const leases = new WeakSet<object>();
const normalized = (e: unknown) =>
  e instanceof GazepointError
    ? e
    : e instanceof BytePortError
      ? new GazepointError(e.code)
      : new GazepointError("transport");
/** Single owned TCP reader/control writer. Commands and common consumption are mutually exclusive.
 * No background reader, polling, reconnection or runtime downloads. Peer/socket buffers can overflow while idle.
 * Deadline/fault/abort closes the link; an unclean/unsettled native close quarantines its object against reuse.
 */
export async function connectGazepoint(
  input: GazepointOptions,
): Promise<GazepointConnection> {
  const o = { ...input },
    source = createSource(o.source),
    wire = createGazepointDecoder({ maxMessageBytes: o.maxMessageBytes });
  const timeout = gazeInteger(o.timeoutMs ?? 15000, 1, 300000),
    closeTimeout = gazeInteger(o.closeTimeoutMs ?? 2000, 1, 30000),
    maxChunk = gazeInteger(o.maxChunkBytes ?? 65536, 32, 1048576),
    maxQueued = gazeInteger(o.maxPendingMessages ?? 64, 1, 4096),
    maxBytes = gazeInteger(o.maxPendingBytes ?? 1048576, 32, 16777216);
  if (typeof o.openPort !== "function") throw new GazepointError("input");
  const expectedTrackerId =
    o.expectedTrackerId === undefined
      ? undefined
      : gazeInteger(o.expectedTrackerId, 1, Number.MAX_SAFE_INTEGER);
  let port: GazepointPort | undefined,
    closed = false,
    busy = false,
    terminal: GazepointError | undefined,
    closing: Promise<GazepointCloseReport> | undefined;
  let pending = new Uint8Array(0),
    offset = 0,
    receipt = 0,
    index = 0,
    queuedBytes = 0,
    commands = 0;
  const queued: GazepointBatch[] = [],
    life = new AbortController(),
    inFlight = new Set<Promise<unknown>>(),
    cancels = new Set<(e: GazepointError) => void>();
  const check = () => {
    if (closed || o.signal?.aborted)
      throw (
        terminal ?? new GazepointError(o.signal?.aborted ? "aborted" : "closed")
      );
  };
  const track = <T>(p: Promise<T>) => {
    inFlight.add(p);
    void p.finally(() => inFlight.delete(p)).catch(() => {});
    return p;
  };
  function close(): Promise<GazepointCloseReport> {
    if (closing) return closing;
    closed = true;
    o.signal?.removeEventListener("abort", aborted);
    const discardedMessages = queued.length,
      discardedBytes =
        queuedBytes + pending.length - offset + wire.stats().pendingBytes;
    queued.length = 0;
    queuedBytes = 0;
    pending = new Uint8Array(0);
    offset = 0;
    wire.clear();
    for (const cancel of [...cancels])
      cancel(terminal ?? new GazepointError("closed"));
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (forced: boolean) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve({
            forced,
            portClosed: port?.closed ?? false,
            discardedMessages,
            discardedBytes,
            nativeAcquisitionStopped: false,
          });
        },
        timer = setTimeout(() => finish(true), closeTimeout);
      if (!port) {
        finish(true);
        return;
      }
      const candidate = port;
      Promise.resolve()
        .then(async () => {
          const result = await candidate.close();
          await Promise.allSettled([...inFlight]);
          const clean = !result.forced && candidate.closed;
          if (clean && !done) leases.delete(candidate);
          return clean;
        })
        .then(
          (clean) => finish(!clean),
          () => finish(true),
        );
    });
    // Register the close promise before invoking abort listeners; host close may reenter synchronously.
    life.abort();
    return closing;
  }
  const aborted = () => {
    terminal = new GazepointError("aborted");
    void close();
  };
  async function run<T>(fn: (deadline: number) => Promise<T>): Promise<T> {
    check();
    if (busy) throw new GazepointError("busy");
    busy = true;
    try {
      return await new Promise<T>((resolve, reject) => {
        let done = false;
        const finish = (e?: GazepointError, value?: T) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            cancels.delete(cancel);
            e ? reject(e) : resolve(value as T);
          },
          cancel = (e: GazepointError) => finish(e),
          deadline = performance.now() + timeout,
          timer = setTimeout(() => {
            terminal = new GazepointError("deadline");
            finish(terminal);
            void close();
          }, timeout);
        cancels.add(cancel);
        Promise.resolve()
          .then(() => {
            check();
            return fn(deadline);
          })
          .then(
            (v) => {
              try {
                check();
                finish(undefined, v);
              } catch (e) {
                finish(normalized(e));
              }
            },
            (e) => finish(normalized(e)),
          );
      });
    } catch (e) {
      terminal = normalized(e);
      await close();
      throw terminal;
    } finally {
      busy = false;
    }
  }
  o.signal?.addEventListener("abort", aborted, { once: true });
  try {
    await run(async () => {
      const candidate = await o.openPort(life.signal);
      if (
        !candidate ||
        candidate.closed ||
        leases.has(candidate) ||
        typeof candidate.read !== "function" ||
        typeof candidate.write !== "function" ||
        typeof candidate.close !== "function" ||
        !candidate.ready ||
        typeof candidate.ready.then !== "function"
      )
        throw new GazepointError("ownership");
      leases.add(candidate);
      void Promise.resolve(candidate.ready).catch(() => {});
      if (closed) {
        void Promise.resolve()
          .then(() => candidate.close())
          .then((r) => {
            if (!r.forced && candidate.closed) leases.delete(candidate);
          })
          .catch(() => {});
        throw terminal ?? new GazepointError("closed");
      }
      port = candidate;
      await track(candidate.ready);
      check();
    });
  } catch (e) {
    await close();
    throw e;
  }
  const next = async (deadline: number): Promise<GazepointBatch> => {
    let reads = 0;
    for (;;) {
      check();
      if (performance.now() >= deadline) throw new GazepointError("deadline");
      if (++reads % 128 === 0) {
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
          throw new GazepointError("capacity");
        pending = Uint8Array.from(part.bytes);
        offset = 0;
        receipt = part.receivedTimeMs;
      }
      let message: GazepointMessage | undefined;
      offset += wire.feed(pending.subarray(offset), (v) => {
        message = v;
        return false;
      });
      if (
        message?.tag === "UPDATE" &&
        expectedTrackerId !== undefined &&
        message.data.ACTIVE_ID !== expectedTrackerId
      )
        throw new GazepointError("ownership", message);
      if (message)
        return {
          source,
          message,
          receivedTimeMs: receipt,
          receivedMessageIndex: index++,
          clock: "native-relative-and-cpu-ticks-not-utc",
        };
    }
  };
  async function command<I extends keyof GazepointGetMap>(
    id: I,
    bytes: Uint8Array,
    state?: unknown,
  ): Promise<GazepointReply<I>> {
    return run(async (deadline) => {
      await track(
        Promise.resolve().then(() => {
          check();
          return port!.write(bytes);
        }),
      );
      check();
      commands++;
      for (;;) {
        const b = await next(deadline),
          m = b.message;
        if (m.tag === "ACK" || m.tag === "NACK") {
          if (m.id !== id) throw new GazepointError("format", m);
          if (m.tag === "NACK") throw new GazepointError("nack", m);
          try {
            const reply = gazepointReply(id, m);
            if (
              id === "TRACKER_ID" &&
              expectedTrackerId !== undefined &&
              ((reply.data as GazepointGetMap["TRACKER_ID"]).ACTIVE_ID !==
                expectedTrackerId ||
                (reply.data as GazepointGetMap["TRACKER_ID"]).SEARCH !== "NONE")
            )
              throw new GazepointError("ownership");
            if (
              state !== undefined &&
              Number(m.attributes.STATE ?? m.attributes.VALUE) !== state
            )
              throw new GazepointError("format");
            return reply;
          } catch (e) {
            throw new GazepointError(normalized(e).code, m);
          }
        }
        if (queued.length >= maxQueued || queuedBytes + m.raw.length > maxBytes)
          throw new GazepointError("capacity");
        queued.push(b);
        queuedBytes += m.raw.length;
      }
    });
  }
  const connection: GazepointConnection = Object.freeze({
    get closed() {
      return closed;
    },
    close,
    stats: () => ({
      ...wire.stats(),
      queuedMessages: queued.length,
      queuedBytes,
      commands,
    }),
    read: () =>
      run(async (deadline) => {
        const first = queued.shift();
        if (first) {
          queuedBytes -= first.message.raw.length;
          return first;
        }
        return next(deadline);
      }),
    get: <I extends keyof GazepointGetMap>(id: I) =>
      command(id, encodeGazepointCommand("GET", id)),
    set: <I extends keyof GazepointSetMap>(
      id: I,
      parameters: GazepointSetMap[I],
    ) => {
      const bytes = encodeGazepointCommand("SET", id, parameters);
      if (
        id === "TRACKER_ID" &&
        expectedTrackerId !== undefined &&
        (parameters as GazepointSetMap["TRACKER_ID"]).ACTIVE_ID !==
          expectedTrackerId
      )
        throw new GazepointError("ownership");
      // Snapshot the intended echo before awaiting I/O; callers cannot mutate the command afterward.
      const state = "STATE" in parameters ? parameters.STATE : undefined;
      return command(id, bytes, state);
    },
  });
  if (expectedTrackerId !== undefined) await connection.get("TRACKER_ID");
  return connection;
}
