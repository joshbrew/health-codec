import { healthGetters } from './types.js';
import { healthReading, healthReady } from './index.js';
import type { HealthMetric, HealthOperationContext, HealthPayload, HealthSourceInfo } from './types.js';

export interface LocalReadRequest {
  readonly signal?: AbortSignal;
}
export interface LocalConnection {
  readonly closed: boolean;
  /** The common bridge awaits close and retains any native cleanup receipt. */
  close(): unknown;
}
/** Await push() in credit/ACK-based producers. Callback-only transports must handle rejection through fail(). */
export interface LocalCallbacks<Reading> {
  push(reading: Reading): Promise<void>;
  fail(error?: unknown): void;
}
export interface LocalRoute<Connection, Reading> {
  /** Pure synchronous selector; undefined means this native reading does not belong to this metric. Preserve the native object or return an explicit projection. */
  readonly select: (reading: Reading, connection: Connection) => unknown;
  readonly start?: (connection: Connection) => unknown;
  readonly stop?: (connection: Connection) => unknown;
}
type Routes<C, R> = Partial<Record<HealthMetric, LocalRoute<C, R>>>;
type Selected<T> = T extends { select: (...args: never[]) => infer Data } ? Exclude<Data, undefined> : never;
type StopResult<T> = T[keyof T] extends infer Route
  ? Route extends { stop: (...args: never[]) => infer Value }
    ? Awaited<Value>
    : never
  : never;
export interface LocalBufferStats {
  readonly retainedReadings: number;
  readonly retainedBytes: number;
  readonly received: number;
  readonly delivered: number;
  readonly ignored: number;
  readonly discarded: number;
}
export interface CallbackDeviceOptions<
  Input,
  Connection extends LocalConnection,
  Reading,
  MetricRoutes extends Routes<Connection, Reading>,
> {
  readonly id: string;
  readonly transport: HealthSourceInfo['transport'];
  /** Construction is inert. This function runs only during setup and receives a lifetime signal, independent of individual read deadlines. */
  readonly connect: (
    input: Input,
    callbacks: LocalCallbacks<Reading>,
    signal: AbortSignal,
  ) => Promise<Connection>;
  readonly routes: MetricRoutes;
  /** Count the full retained backing buffers, not just view lengths; native metadata should also fit your estimate. No payload is cloned. */
  readonly retainedBytes: (reading: Reading) => number;
  /** Default4, maximum64, including the reading currently held by a consumer. Overflow closes the source rather than silently dropping data. */
  readonly maxBufferedReadings?: number;
  /** Default1MiB, maximum64MiB. This is an additional bridge bound; native byte/packet limits still apply. */
  readonly maxBufferedBytes?: number;
  /** Passive sources can retain bounded data before the first read; explicitly started protocols should use false. Default true. */
  readonly bufferWhileIdle?: boolean;
}
export type CallbackDeviceDefinition<Input, C extends LocalConnection, R, M extends Routes<C, R>> = {
  readonly id: string;
  readonly transport: HealthSourceInfo['transport'];
  readonly setup: (
    input: Input,
    context: HealthOperationContext,
  ) => Promise<{ readonly status: 'ready'; readonly session: C }>;
  readonly disconnect: (context: HealthOperationContext<C>) => Promise<void>;
  /** Full active native tools and acquisition diagnostics. */
  readonly api: {
    /** Active native connection, with all its original methods/JSDoc. Throws closed before setup or after disconnection. Do not mix native stream commands with an active common reader. */
    connection(): C;
    /** Buffer/flow counters only; no samples, credentials or native exception text. */
    bufferStats(): LocalBufferStats;
    readonly lastStopResult: StopResult<M> | undefined;
    /** Most recent session's native cleanup receipt, when the adapter returns one. */
    readonly lastCloseResult: Awaited<ReturnType<C['close']>> | undefined;
  };
  readonly streams: {
    readonly [K in keyof M]: (
      request: LocalReadRequest | undefined,
      context: HealthOperationContext<C>,
    ) => AsyncGenerator<HealthPayload<Selected<M[K]>, R>>;
  };
} & {
  readonly [K in keyof M as K extends HealthMetric ? (typeof healthGetters)[K] : never]: (
    request: LocalReadRequest | undefined,
    context: HealthOperationContext<C>,
  ) => Promise<HealthPayload<Selected<M[K]>, R>>;
};

export class LocalDeviceError extends Error {
  constructor(readonly code: 'busy' | 'closed' | 'aborted' | 'capacity' | 'invalid-output' | 'source-error') {
    super(`Local source ${code}`);
    this.name = 'LocalDeviceError';
  }
}
const bound = (value: number, min: number, max: number) => {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new RangeError('Invalid local buffer bounds');
  return value;
};
interface Entry<R> {
  value: R;
  bytes: number;
  ack: () => void;
}

/** Callback-to-iterator bridge. One consumer per physical session; ACK/credit remains held until the consumer advances or closes.
 * Abort/deadline closes the physical session, so an abandoned control/read cannot keep sampling unnoticed.
 * No timers, polling, payload copies, worker imports or SDK dependencies are introduced here.
 */
export function callbackDevice<Input, C extends LocalConnection, R, M extends Routes<C, R>>(
  options: CallbackDeviceOptions<Input, C, R, M>,
): CallbackDeviceDefinition<Input, C, R, M> {
  options = { ...options };
  const capacity = bound(options.maxBufferedReadings ?? 4, 1, 64),
    byteLimit = bound(options.maxBufferedBytes ?? 1048576, 1, 67108864);
  if (
    typeof options.connect !== 'function' ||
    typeof options.retainedBytes !== 'function' ||
    !options.routes ||
    (options.bufferWhileIdle !== undefined && typeof options.bufferWhileIdle !== 'boolean')
  )
    throw new TypeError('Invalid callback source');
  const routes = new Map<HealthMetric, LocalRoute<C, R>>();
  for (const [metric, route] of Object.entries(options.routes)) {
    if (
      !Object.hasOwn(healthGetters, metric) ||
      !route ||
      typeof route.select !== 'function' ||
      (route.start !== undefined && typeof route.start !== 'function') ||
      (route.stop !== undefined && typeof route.stop !== 'function')
    )
      throw new TypeError('Invalid local route');
    routes.set(metric as HealthMetric, Object.freeze({ ...route }));
  }
  if (!routes.size) throw new TypeError('At least one local metric is required');
  interface State {
    connection?: C;
    life: AbortController;
    closed: boolean;
    busy: boolean;
    route?: LocalRoute<C, R>;
    entries: (Entry<R> | undefined)[];
    head: number;
    count: number;
    held?: Entry<R>;
    bytes: number;
    received: number;
    delivered: number;
    ignored: number;
    discarded: number;
    wait?: { resolve: () => void; reject: (error: LocalDeviceError) => void };
    error?: LocalDeviceError;
    closing?: Promise<void>;
    closePending: boolean;
    lastStop?: unknown;
    lastClose?: unknown;
  }
  let current: State | undefined,
    opening = false;
  const stats = (s?: State): LocalBufferStats =>
    Object.freeze({
      retainedReadings: s ? s.count + (s.held ? 1 : 0) : 0,
      retainedBytes: s?.bytes ?? 0,
      received: s?.received ?? 0,
      delivered: s?.delivered ?? 0,
      ignored: s?.ignored ?? 0,
      discarded: s?.discarded ?? 0,
    });
  function release(s: State, entry?: Entry<R>) {
    if (entry) {
      s.bytes -= entry.bytes;
      entry.ack();
    }
  }
  function shift(s: State) {
    if (!s.count) return;
    const entry = s.entries[s.head]!;
    s.entries[s.head] = undefined;
    s.head = (s.head + 1) % capacity;
    s.count--;
    return entry;
  }
  function clear(s: State) {
    if (s.held) {
      release(s, s.held);
      s.held = undefined;
    }
    while (s.count) {
      s.discarded++;
      release(s, shift(s));
    }
  }
  async function close(s: State, error = new LocalDeviceError('closed')): Promise<void> {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve()
      .then(async () => {
        if (s.connection) s.lastClose = await s.connection.close();
      })
      .finally(() => { s.closePending = false; });
    s.wait?.reject(s.error);
    s.wait = undefined;
    clear(s);
    s.life.abort();
    return s.closing;
  }
  const fail = (s: State, error?: unknown) => {
    void close(s, error instanceof LocalDeviceError ? error : new LocalDeviceError('source-error')).catch(
      () => {},
    );
  };
  async function push(s: State, value: R): Promise<void> {
    if (s.closed) throw s.error ?? new LocalDeviceError('closed');
    s.received++;
    try {
      if (
        (s.route && s.connection && s.route.select(value, s.connection) === undefined) ||
        (!s.route && options.bufferWhileIdle === false)
      ) {
        s.ignored++;
        return;
      }
      const bytes = bound(options.retainedBytes(value), 0, 67108864);
      if (s.count + (s.held ? 1 : 0) >= capacity || s.bytes + bytes > byteLimit)
        throw new LocalDeviceError('capacity');
      let ack!: () => void;
      const credit = new Promise<void>((resolve) => (ack = resolve)),
        entry = { value, bytes, ack };
      s.entries[(s.head + s.count) % capacity] = entry;
      s.count++;
      s.bytes += bytes;
      s.wait?.resolve();
      s.wait = undefined;
      await credit;
    } catch (error) {
      fail(s, error);
      throw error instanceof LocalDeviceError ? error : new LocalDeviceError('source-error');
    }
  }
  async function take(s: State, route: LocalRoute<C, R>): Promise<{ entry: Entry<R>; data: unknown }> {
    if (s.held) {
      release(s, s.held);
      s.held = undefined;
    }
    for (;;) {
      if (s.closed) throw s.error ?? new LocalDeviceError('closed');
      const entry = shift(s);
      if (entry) {
        let data: unknown;
        try {
          data = route.select(entry.value, s.connection!);
          if (data && typeof (data as { then?: unknown }).then === 'function')
            throw new LocalDeviceError('invalid-output');
        } catch (error) {
          release(s, entry);
          fail(s, error);
          throw error;
        }
        if (data === undefined) {
          s.ignored++;
          release(s, entry);
          continue;
        }
        s.held = entry;
        s.delivered++;
        return { entry, data };
      }
      await new Promise<void>((resolve, reject) => (s.wait = { resolve, reject }));
    }
  }
  async function* consume(
    metric: HealthMetric,
    _request: LocalReadRequest | undefined,
    context: HealthOperationContext<C>,
  ): AsyncGenerator<HealthPayload<unknown, R>> {
    const s = current,
      route = routes.get(metric);
    if (!s || s.closed || s.connection !== context.session || !route) throw new LocalDeviceError('closed');
    if (s.busy) throw new LocalDeviceError('busy');
    if (context.signal.aborted) throw new LocalDeviceError('aborted');
    s.busy = true;
    s.route = route;
    const aborted = () => fail(s, new LocalDeviceError('aborted'));
    context.signal.addEventListener('abort', aborted, { once: true });
    try {
      await route.start?.(s.connection!);
      if (context.signal.aborted || s.closed) throw s.error ?? new LocalDeviceError('aborted');
      while (!s.closed) {
        const { entry, data } = await take(s, route);
        yield healthReading(data, entry.value);
      }
      if (s.error) throw s.error;
    } finally {
      try {
        if (!s.closed) s.lastStop = await route.stop?.(s.connection!);
      } catch (error) {
        fail(s, error);
        throw error;
      } finally {
        context.signal.removeEventListener('abort', aborted);
        if (s.held) {
          release(s, s.held);
          s.held = undefined;
        }
        if (options.bufferWhileIdle === false) clear(s);
        s.route = undefined;
        s.busy = false;
      }
    }
  }
  const streams: Record<string, unknown> = {},
    readers: Record<string, unknown> = {};
  for (const metric of routes.keys()) {
    streams[metric] = (request: LocalReadRequest | undefined, context: HealthOperationContext<C>) =>
      consume(metric, request, context);
    readers[healthGetters[metric]] = async (
      request: LocalReadRequest | undefined,
      context: HealthOperationContext<C>,
    ) => {
      const iterator = consume(metric, request, context);
      try {
        const first = await iterator.next();
        if (first.done) throw new LocalDeviceError('closed');
        return first.value;
      } finally {
        await iterator.return(undefined);
      }
    };
  }
  const api = Object.freeze({
    connection() {
      if (!current?.connection || current.closed || current.connection.closed)
        throw new LocalDeviceError('closed');
      return current.connection;
    },
    bufferStats: () => stats(current),
    get lastStopResult() {
      return current?.lastStop;
    },
    get lastCloseResult() {
      return current?.lastClose;
    },
  });
  const definition = {
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input: Input, context: HealthOperationContext) {
      if (opening || (current && (!current.closed || current.closePending)))
        throw new LocalDeviceError('busy');
      opening = true;
      const s: State = {
        life: new AbortController(),
        closed: false,
        busy: false,
        closePending: false,
        entries: new Array(capacity),
        head: 0,
        count: 0,
        bytes: 0,
        received: 0,
        delivered: 0,
        ignored: 0,
        discarded: 0,
      };
      current = s;
      const aborted = () => fail(s, new LocalDeviceError('aborted'));
      context.signal.addEventListener('abort', aborted, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError('aborted');
        const connection = await options.connect(
          input,
          { push: (value) => push(s, value), fail: (error) => fail(s, error) },
          s.life.signal,
        );
        if (s.closed || context.signal.aborted) {
          s.lastClose = await connection.close();
          throw s.error ?? new LocalDeviceError('aborted');
        }
        s.connection = connection;
        return healthReady(connection);
      } catch (error) {
        await close(s).catch(() => {});
        throw error;
      } finally {
        opening = false;
        context.signal.removeEventListener('abort', aborted);
      }
    },
    async disconnect(context: HealthOperationContext<C>) {
      const s = current;
      if (s && s.connection === context.session) await close(s);
    },
  };
  return Object.freeze(definition) as CallbackDeviceDefinition<Input, C, R, M>;
}
