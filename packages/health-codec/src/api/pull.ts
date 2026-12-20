import { healthGetters } from "./types.js";
import { healthReading, healthReady } from "./index.js";
import { LocalDeviceError } from "./callback.js";
import type { LocalReadRequest } from "./callback.js";
import type {
  HealthMetric,
  HealthOperationContext,
  HealthPayload,
  HealthSourceInfo,
} from "./types.js";

/** A pull session may already acquire in a native ring. The common layer adds no prefetch or sample queue. */
export interface PullConnection {
  readonly closed: boolean;
  readonly ready?: Promise<unknown>;
  close(): unknown;
}
export interface PullRoute<C, R> {
  /** Independent native ring/socket identity. Omit to share one exclusive reader across all routes. */
  readonly readerKey?: string;
  /** Native nonblocking pull; null means no data yet. Never poll independently of the common consumer. */
  readonly read: (connection: C) => Promise<R | null>;
  /** Synchronous projection. undefined skips an unrelated batch; skipped batches are counted, not retained. */
  readonly select: (reading: R, connection: C) => unknown;
  /** Extract the source payload when read() returns it alongside a projection. Defaults to the entire reading. */
  readonly raw?: (reading: R) => unknown;
}
type Routes<C, R> = Partial<Record<HealthMetric, PullRoute<C, R>>>;
type Selected<T> = T extends { select: (...args: never[]) => infer D }
  ? Exclude<D, undefined>
  : never;
/** A route with a more specific read result keeps that raw shape in its hints. */
type RouteRaw<T, Fallback> = T extends { raw: (...args: never[]) => infer Raw }
  ? Raw
  : T extends {
  read: (...args: never[]) => Promise<infer R>;
}
  ? Exclude<R, null>
  : Fallback;
export interface PullDeviceOptions<
  Input,
  C extends PullConnection,
  R,
  M extends Routes<C, R>,
> {
  readonly id: string;
  readonly transport: HealthSourceInfo["transport"];
  /** If setup fails after acquiring native resources, an error may carry an own data
   * property closeResult with the original native close receipt. It is retained on
   * api.lastCloseResult even when no connection handle could be returned. */
  readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
  readonly routes: M;
  /** Optional descriptor/selection checks, after native ready and before common readiness. */
  readonly validate?: (connection: C, input: Input) => void | Promise<void>;
  /** Finite sources may mark a checked final reading. Evaluated before projection/yield; streams then finish without another pull. */
  readonly isDone?: (reading: R) => boolean;
  /** Empty pulls back off from 10ms to 250ms by default; no timer remains while a frame is yielded or the reader is idle. */
  readonly emptyPollMs?: number;
  readonly maxEmptyPollMs?: number;
  /** Maximum unrelated batches per requested reading, default64; prevents an endless hot discard loop. */
  readonly maxSkippedReadings?: number;
}
export type PullDeviceDefinition<
  Input,
  C extends PullConnection,
  R,
  M extends Routes<C, R>,
> = {
  readonly id: string;
  readonly transport: HealthSourceInfo["transport"];
  readonly setup: (
    input: Input,
    context: HealthOperationContext,
  ) => Promise<{ readonly status: "ready"; readonly session: C }>;
  readonly disconnect: (context: HealthOperationContext<C>) => Promise<void>;
  /** Full active native session, demand-driven pull counters and original close report. */
  readonly api: {
    connection(): C;
    stats(): Readonly<{
      pulls: number;
      emptyPulls: number;
      ignored: number;
      delivered: number;
    }>;
    readonly lastCloseResult: Awaited<ReturnType<C["close"]>> | undefined;
  };
  readonly streams: {
    readonly [K in keyof M]: (
      request: LocalReadRequest | undefined,
      context: HealthOperationContext<C>,
    ) => AsyncGenerator<HealthPayload<Selected<M[K]>, RouteRaw<M[K], R>>>;
  };
} & {
  readonly [
    K in keyof M as K extends HealthMetric ? (typeof healthGetters)[K] : never
  ]: (
    request: LocalReadRequest | undefined,
    context: HealthOperationContext<C>,
  ) => Promise<HealthPayload<Selected<M[K]>, RouteRaw<M[K], R>>>;
};
const bounded = (n: number, min: number, max: number) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RangeError("Invalid pull source limits");
  return n;
};

/** Own one native session and one consumer lease. Raw identities/clocks are untouched; abort/fault closes the owned session.
 * Normal getter completion/iterator return releases the reader but leaves the session/native acquisition alive until disconnect.
 * Native idle leases/ring overwrite remain visible native behavior; no keepalive, reconnection or background drain is invented.
 */
export function pullDevice<
  Input,
  C extends PullConnection,
  R,
  M extends Routes<C, R>,
>(
  options: PullDeviceOptions<Input, C, R, M>,
): PullDeviceDefinition<Input, C, R, M> {
  options = { ...options };
  const firstWait = bounded(options.emptyPollMs ?? 10, 1, 1000),
    maxWait = bounded(options.maxEmptyPollMs ?? 250, firstWait, 5000),
    maxSkip = bounded(options.maxSkippedReadings ?? 64, 1, 4096);
  if (
    typeof options.connect !== "function" ||
    (options.validate !== undefined &&
      typeof options.validate !== "function") ||
    (options.isDone !== undefined && typeof options.isDone !== "function")
  )
    throw new TypeError("Invalid pull source");
  const routes = new Map<HealthMetric, PullRoute<C, R>>();
  for (const [key, value] of Object.entries(options.routes ?? {})) {
    if (
      !Object.hasOwn(healthGetters, key) ||
      !value ||
      typeof value.read !== "function" ||
      typeof value.select !== "function" ||
      (value.raw !== undefined && typeof value.raw !== "function") ||
      (value.readerKey !== undefined &&
        (typeof value.readerKey !== "string" ||
          !value.readerKey.length ||
          value.readerKey.length > 256 ||
          value.readerKey.includes("\0")))
    )
      throw new TypeError("Invalid pull route");
    routes.set(key as HealthMetric, Object.freeze({ ...value }));
  }
  if (!routes.size) throw new TypeError("At least one pull route required");
  interface State {
    connection?: C;
    closed: boolean;
    readers: Set<string>;
    opening: boolean;
    closing?: Promise<void>;
    closePending: boolean;
    life: AbortController;
    error?: LocalDeviceError;
    lastClose?: unknown;
    pulls: number;
    emptyPulls: number;
    ignored: number;
    delivered: number;
  }
  let current: State | undefined;
  function close(
    s: State,
    error = new LocalDeviceError("closed"),
  ): Promise<void> {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve()
      .then(async () => {
        if (s.connection) s.lastClose = await s.connection.close();
      })
      .finally(() => {
        s.closePending = false;
      });
    s.life.abort();
    return s.closing;
  }
  const fail = (s: State, error: unknown) => {
    void close(
      s,
      error instanceof LocalDeviceError
        ? error
        : new LocalDeviceError("source-error"),
    ).catch(() => {});
  };
  const check = (s: State) => {
    if (s.closed || s.connection?.closed)
      throw s.error ?? new LocalDeviceError("closed");
  };
  function wait(s: State, ms: number) {
    return new Promise<void>((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        s.life.signal.removeEventListener("abort", abort);
        reject(s.error ?? new LocalDeviceError("aborted"));
      };
      const timer = setTimeout(() => {
        s.life.signal.removeEventListener("abort", abort);
        resolve();
      }, ms);
      s.life.signal.addEventListener("abort", abort, { once: true });
      if (s.life.signal.aborted) abort();
    });
  }
  async function* consume(
    metric: HealthMetric,
    _request: LocalReadRequest | undefined,
    context: HealthOperationContext<C>,
  ): AsyncGenerator<HealthPayload<unknown, unknown>> {
    const s = current,
      route = routes.get(metric);
    if (!s || s.connection !== context.session || !route)
      throw new LocalDeviceError("closed");
    check(s);
    const readerKey = route.readerKey ?? "";
    if (s.readers.has(readerKey)) throw new LocalDeviceError("busy");
    if (context.signal.aborted) throw new LocalDeviceError("aborted");
    s.readers.add(readerKey);
    const abort = () => fail(s, new LocalDeviceError("aborted"));
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      let pause = firstWait,
        skipped = 0;
      for (;;) {
        check(s);
        s.pulls++;
        const raw = await route.read(s.connection!);
        check(s);
        if (raw === null) {
          s.emptyPulls++;
          await wait(s, pause);
          pause = Math.min(pause * 2, maxWait);
          continue;
        }
        pause = firstWait;
        const end: unknown = options.isDone?.(raw);
        if (end !== undefined && typeof end !== "boolean") {
          void Promise.resolve(end).catch(() => {});
          throw new LocalDeviceError("invalid-output");
        }
        const done = end === true;
        const data = route.select(raw, s.connection!);
        if (data && typeof (data as { then?: unknown }).then === "function")
          throw new LocalDeviceError("invalid-output");
        if (data === undefined) {
          s.ignored++;
          if (done) return;
          if (++skipped > maxSkip) throw new LocalDeviceError("capacity");
          continue;
        }
        skipped = 0;
        s.delivered++;
        yield healthReading(data, route.raw ? route.raw(raw) : raw);
        if (done) return;
      }
    } catch (error) {
      fail(s, error);
      throw error;
    } finally {
      context.signal.removeEventListener("abort", abort);
      s.readers.delete(readerKey);
    }
  }
  const streams: Record<string, unknown> = {},
    readers: Record<string, unknown> = {};
  for (const metric of routes.keys()) {
    streams[metric] = (
      request: LocalReadRequest | undefined,
      context: HealthOperationContext<C>,
    ) => consume(metric, request, context);
    readers[healthGetters[metric]] = async (
      request: LocalReadRequest | undefined,
      context: HealthOperationContext<C>,
    ) => {
      const iterator = consume(metric, request, context);
      try {
        const first = await iterator.next();
        if (first.done) throw new LocalDeviceError("closed");
        return first.value;
      } finally {
        await iterator.return(undefined);
      }
    };
  }
  const api = Object.freeze({
    connection() {
      if (!current?.connection) throw new LocalDeviceError("closed");
      check(current);
      return current.connection;
    },
    stats: () =>
      Object.freeze({
        pulls: current?.pulls ?? 0,
        emptyPulls: current?.emptyPulls ?? 0,
        ignored: current?.ignored ?? 0,
        delivered: current?.delivered ?? 0,
      }),
    get lastCloseResult() {
      return current?.lastClose;
    },
  });
  return Object.freeze({
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input: Input, context: HealthOperationContext) {
      if (
        current &&
        (current.opening || current.closePending || !current.closed)
      )
        throw new LocalDeviceError("busy");
      const s: State = {
        closed: false,
        readers: new Set(),
        opening: true,
        closePending: false,
        life: new AbortController(),
        pulls: 0,
        emptyPulls: 0,
        ignored: 0,
        delivered: 0,
      };
      current = s;
      const abort = () => fail(s, new LocalDeviceError("aborted"));
      context.signal.addEventListener("abort", abort, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError("aborted");
        const result = options.connect(input, s.life.signal);
        s.connection =
          result && typeof (result as Promise<C>).then === "function"
            ? await result
            : (result as C);
        if (s.closed || context.signal.aborted) {
          s.lastClose = await s.connection.close();
          throw s.error ?? new LocalDeviceError("aborted");
        }
        // Install before awaiting readiness: native startup may block until its own deadline.
        s.life.signal.addEventListener(
          "abort",
          () => {
            void close(s).catch(() => {});
          },
          { once: true },
        );
        await s.connection.ready;
        check(s);
        await options.validate?.(s.connection, input);
        check(s);
        return healthReady(s.connection);
      } catch (error) {
        if (!s.connection && error && typeof error === "object") {
          const receipt = Object.getOwnPropertyDescriptor(error, "closeResult");
          if (receipt && "value" in receipt) s.lastClose = receipt.value;
        }
        await close(s).catch(() => {});
        throw error;
      } finally {
        s.opening = false;
        context.signal.removeEventListener("abort", abort);
      }
    },
    async disconnect(context: HealthOperationContext<C>) {
      if (current?.connection === context.session) await close(current);
    },
  }) as PullDeviceDefinition<Input, C, R, M>;
}
