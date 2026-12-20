import { healthGetters, HealthStartError } from './types.js';
import { streamControls } from './recording.js';
export type * from './recording.js';
export * from './sample-buffer.js';
import type {
  HealthApiOptions,
  HealthDeviceDefinition,
  HealthDeviceHandle,
  HealthFailure,
  HealthGetter,
  HealthMetric,
  HealthOperation,
  HealthOperationContext,
  HealthPayload,
  HealthSetupResult,
  HealthSourceInfo,
} from './types.js';
export * from './types.js';
export { consumeHealthStream } from './stream.js';
export type { HealthStreamCallback } from './stream.js';

// Validate outputs without asking TypeScript to infer T from its own return types.
// This keeps the concrete arguments of inline drivers with async generators.
type OperationReturning<R> = (...args: never[]) => R | PromiseLike<R>;
type ReadingFields = Pick<HealthPayload, 'data' | 'raw'>;
type ValidReaders = Partial<Record<HealthGetter, OperationReturning<ReadingFields | HealthFailure>>>;
type ValidSetup = {
  readonly setup: OperationReturning<HealthSetupResult<unknown> | HealthFailure>;
};
type ValidCommands<T> = T extends { readonly commands: infer C }
  ? { readonly commands: { readonly [K in keyof C]: C[K] extends HealthOperation ? C[K] : never } }
  : unknown;
type ValidStreams<T> = T extends { readonly streams: infer Streams }
  ? {
      readonly streams: {
        [K in keyof Streams]: Streams[K] extends HealthOperation
          ? Awaited<ReturnType<Streams[K]>> extends AsyncIterable<
              HealthPayload<unknown, unknown, unknown> | HealthFailure
            >
            ? Streams[K]
            : never
          : never;
      };
    }
  : unknown;
/** Preserve every concrete setup/request/output/native method type. No source, radio, SDK or background job is loaded here. */
export function defineHealthDevice<T extends HealthDeviceDefinition & ValidReaders & ValidSetup>(
  definition: T & ValidStreams<T> & ValidCommands<T>,
): Readonly<T> {
  return Object.freeze({ ...definition });
}
/** Mark a completed source setup without widening its concrete session type. */
export function healthReady<Session>(session: Session): {
  readonly status: 'ready';
  readonly session: Session;
} {
  return { status: 'ready', session };
}
/** Request a source-specific user action without logging credentials or initiating an implicit connection. */
export function healthAction(action: import('./types.js').HealthSetupAction): {
  readonly status: 'action-required';
  readonly action: import('./types.js').HealthSetupAction;
} {
  return { status: 'action-required', action };
}
/** Wrap native data unchanged. Supply a separate projection only when the adapter can justify its meaning and units. */
export function healthReading<Raw>(raw: Raw): HealthPayload<Raw, Raw>;
export function healthReading<Data, Raw, Standard = never>(
  data: Data,
  raw: Raw,
  standard?: Standard,
): HealthPayload<Data, Raw, Standard>;
export function healthReading(
  data: unknown,
  raw: unknown = data,
  standard?: unknown,
): HealthPayload<unknown, unknown, unknown> {
  return { data, raw, ...(standard === undefined ? {} : { standard }) };
}

const metrics = /* @__PURE__ */ Object.keys(healthGetters) as HealthMetric[];
const bounded = (n: number, min: number, max: number) => {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new TypeError('Invalid health API bounds');
  return n;
};
const operation = (v: unknown): v is HealthOperation => typeof v === 'function';
const signalOf = (v: unknown): AbortSignal | undefined => {
  const value = v && typeof v === 'object' && 'signal' in v ? (v as { signal?: unknown }).signal : undefined;
  return value instanceof AbortSignal ? value : undefined;
};
const isObject = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object';

/** Concrete keys select concrete device types: api.device('polar') retains that plug-in's setup, outputs and native API operations. */
export function createHealthApi<S extends Record<string, HealthDeviceDefinition>>(
  sources: S & { [K in keyof S]: ValidCommands<S[K]> },
  options: HealthApiOptions = {},
) {
  const max = bounded(options.maxConcurrent ?? 4, 1, 32),
    timeout = bounded(options.timeoutMs ?? 30000, 1, 300000),
    setupTimeout = bounded(options.setupTimeoutMs ?? 120000, 1, 600000);
  const clock = options.clock ?? Date.now,
    handles = Object.create(null) as { [K in keyof S]: HealthDeviceHandle<S[K]> };
  const keys = Object.keys(sources);
  if (keys.length > 128) throw new TypeError('Too many health sources');
  for (const handleId of keys) {
    if (
      !/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(handleId) ||
      ['constructor', 'prototype', '__proto__'].includes(handleId)
    )
      throw new TypeError('Invalid health source key');
    const definition = sources[handleId];
    if (
      !definition ||
      !operation(definition.setup) ||
      typeof definition.id !== 'string' ||
      !definition.id.length ||
      definition.id.length > 128 ||
      /[\x00-\x1f\x7f]/.test(definition.id) ||
      typeof definition.transport !== 'string' ||
      !definition.transport.length ||
      definition.transport.length > 64
    )
      throw new TypeError('Invalid health source definition');
    const source: HealthSourceInfo = Object.freeze({
      handleId,
      id: definition.id,
      transport: definition.transport,
    });
    const readers = new Map(
      metrics
        .filter((m) => operation(definition[healthGetters[m]]))
        .map((m) => [m, definition[healthGetters[m]]!]),
    );
    const streamReaders = new Map(
      metrics.filter((m) => operation(definition.streams?.[m])).map((m) => [m, definition.streams![m]!]),
    );
    const commands = new Map<string, HealthOperation>();
    if (definition.commands !== undefined) {
      if (
        !isObject(definition.commands) ||
        Array.isArray(definition.commands) ||
        Object.keys(definition.commands).length > 128
      )
        throw new TypeError('Invalid health commands');
      for (const [name, fn] of Object.entries(definition.commands)) {
        if (
          !/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(name) ||
          ['then', 'constructor', 'prototype', '__proto__'].includes(name) ||
          !operation(fn)
        )
          throw new TypeError('Invalid health command');
        commands.set(name, fn);
      }
    }
    const terminalNames = definition.terminalCommands ?? [];
    if (!Array.isArray(terminalNames) || terminalNames.length > 128 || new Set(terminalNames).size !== terminalNames.length || terminalNames.some(name => typeof name !== 'string' || !commands.has(name)))
      throw new TypeError('Invalid terminal health commands');
    const terminalCommands = new Set(terminalNames);
    const reservedNames = definition.reservedCommands ?? [];
    if (!Array.isArray(reservedNames) || reservedNames.length > 128 || new Set(reservedNames).size !== reservedNames.length || reservedNames.some(name => typeof name !== 'string' || !commands.has(name)))
      throw new TypeError('Invalid reserved health commands');
    const reservedCommands = new Set(reservedNames);
    const reservedPending = new Set<AbortController>();
    const pending = new Set<AbortController>(),
      openStreams = new Set<{ abort: AbortController; iterator?: AsyncIterator<unknown> }>();
    const streamPending = new Map<AbortController, AbortSignal>();
    const activeCount = () => {
      const signals = new Set([...openStreams].map((s) => s.abort.signal));
      return openStreams.size + [...pending].filter((c) => !reservedPending.has(c) && !signals.has(streamPending.get(c)!)).length;
    };
    let closingNative = false;
    let disconnecting: Promise<void> | undefined;
    let state: 'setup-required' | 'setting-up' | 'action-required' | 'ready' = 'setup-required',
      session: unknown,
      epoch = 0;
    let starting: { input: unknown; promise: Promise<unknown> } | undefined;
    const failure = (status: HealthFailure['status'], name: string, code?: string): HealthFailure =>
      Object.freeze({ status, source, operation: name, ...(code ? { code } : {}) });
    const safeError = (e: unknown, name: string) =>
      failure(
        'source-error',
        name,
        isObject(e) && typeof e.code === 'string' && /^[A-Za-z0-9._-]{1,64}$/.test(e.code)
          ? e.code
          : 'source-error',
      );
    const context = (signal: AbortSignal): HealthOperationContext => ({ source, session, signal });

    /** Reserve an operation until its actual promise settles, even if a noncooperative source ignores cancellation. */
    function invoke(
      fn: HealthOperation,
      name: string,
      args: unknown[],
      external?: AbortSignal,
      long = false,
      onLate?: (result: unknown) => void,
      withinStream = false,
      contextSignal?: AbortSignal,
      reserved = false,
    ): Promise<unknown | HealthFailure> {
      if (reserved ? name !== 'disconnect' && reservedPending.size >= max : !withinStream && activeCount() >= max)
        return Promise.resolve(failure('busy', name));
      if (external?.aborted) return Promise.resolve(failure('aborted', name));
      const controller = new AbortController(),
        generation = epoch;
      pending.add(controller);
      if (reserved) reservedPending.add(controller);
      if (withinStream && contextSignal) streamPending.set(controller, contextSignal);
      return new Promise((resolve) => {
        let returned = false,
          timer: ReturnType<typeof setTimeout>;
        const finish = (value: unknown) => {
          if (returned) return;
          returned = true;
          clearTimeout(timer);
          external?.removeEventListener('abort', aborted);
          resolve(value);
        };
        const aborted = () => {
          controller.abort();
          finish(failure('aborted', name));
        };
        external?.addEventListener('abort', aborted, { once: true });
        controller.signal.addEventListener(
          'abort',
          () => finish(failure(generation === epoch ? 'aborted' : 'closed', name)),
          { once: true },
        );
        timer = setTimeout(
          () => {
            finish(failure('deadline', name));
            controller.abort();
          },
          long ? setupTimeout : timeout,
        );
        Promise.resolve()
          .then(async () => {
            if (name !== 'disconnect') await options.authorize?.(Object.freeze({ source, operation: name }));
            if (controller.signal.aborted || generation !== epoch) return failure('closed', name);
            return Reflect.apply(fn, definition, [...args, context(contextSignal ?? controller.signal)]);
          })
          .then(
            (value) => {
              pending.delete(controller);
              reservedPending.delete(controller);
              streamPending.delete(controller);
              if (returned || generation !== epoch) {
                if (onLate) onLate(value);
                return;
              }
              finish(value);
            },
            (error) => {
              pending.delete(controller);
              reservedPending.delete(controller);
              streamPending.delete(controller);
              finish(safeError(error, name));
            },
          );
        if (external?.aborted) aborted();
      });
    }
    function reading(metric: HealthMetric, value: unknown) {
      if (
        isObject(value) &&
        typeof value.status === 'string' &&
        ['unsupported', 'setup-required', 'busy', 'aborted', 'deadline', 'closed', 'source-error'].includes(
          value.status,
        )
      )
        return failure(
          value.status as HealthFailure['status'],
          healthGetters[metric],
          typeof value.code === 'string' && /^[A-Za-z0-9._-]{1,64}$/.test(value.code)
            ? value.code
            : undefined,
        );
      if (!isObject(value) || !Object.hasOwn(value, 'data') || !Object.hasOwn(value, 'raw'))
        return failure('source-error', healthGetters[metric], 'invalid-output');
      const receivedTimeMs = clock();
      if (!Number.isSafeInteger(receivedTimeMs) || receivedTimeMs < 0)
        return failure('source-error', healthGetters[metric], 'invalid-clock');
      return Object.freeze({
        status: 'ok',
        source,
        receivedTimeMs,
        data: Object.freeze({ [metric]: value.data }),
        raw: value.raw,
        ...(value.standard === undefined ? {} : { standard: value.standard }),
      });
    }
    async function read(metric: HealthMetric, ...args: unknown[]) {
      if (!Object.hasOwn(healthGetters, metric)) throw new TypeError('Unknown health metric');
      const fn = readers.get(metric),
        name = healthGetters[metric];
      if (!fn) return failure('unsupported', name);
      if (state !== 'ready') return failure('setup-required', name);
      const result = await invoke(fn, name, args.length ? [args[0]] : [undefined], signalOf(args[0]));
      return reading(metric, result);
    }
    async function getData(requests: Record<string, unknown>) {
      if (!isObject(requests) || Array.isArray(requests)) throw new TypeError('Invalid metric requests');
      const requested = Object.keys(requests) as HealthMetric[];
      if (
        !requested.length ||
        requested.length > metrics.length ||
        requested.some((m) => !Object.hasOwn(healthGetters, m))
      )
        throw new TypeError('Unknown health metric');
      const generation = epoch,
        data: Record<string, unknown> = Object.create(null),
        raw: Record<string, unknown> = Object.create(null),
        results: Record<string, unknown> = Object.create(null);
      let complete = true;
      for (const metric of requested) {
        const result =
          generation === epoch
            ? await read(metric, requests[metric])
            : failure('closed', healthGetters[metric]);
        results[metric] = result;
        if (result.status === 'ok') {
          data[metric] = result.data[metric];
          raw[metric] = result.raw;
        } else complete = false;
      }
      if (generation !== epoch) {
        for (const metric of requested) {
          delete data[metric];
          delete raw[metric];
          results[metric] = failure('closed', healthGetters[metric]);
        }
        complete = false;
      }
      return Object.freeze({
        status: complete ? 'complete' : 'partial',
        source,
        data: Object.freeze(data),
        raw: Object.freeze(raw),
        results: Object.freeze(results),
      });
    }
    async function dispose(value: unknown) {
      if (
        isObject(value) &&
        value.status === 'ready' &&
        Object.hasOwn(value, 'session') &&
        operation(definition.disconnect)
      ) {
        try {
          await Reflect.apply(definition.disconnect, definition, [
            { source, session: value.session, signal: new AbortController().signal },
          ]);
        } catch {
          /* A late session is fenced; no payload/error is logged. */
        }
      }
    }
    async function control(
      name: 'setup' | 'beginLogin' | 'completeLogin' | 'refreshToken',
      ...args: unknown[]
    ) {
      const fn = definition[name];
      if (!operation(fn)) return failure('unsupported', name);
      if (closingNative) return failure('busy', name);
      if ((name !== 'refreshToken' && state === 'ready') || state === 'setting-up')
        return failure('busy', name);
      if (name === 'refreshToken' && state !== 'ready') return failure('setup-required', name);
      const previous = state,
        generation = epoch;
      if (name !== 'refreshToken') state = 'setting-up';
      const result = await invoke(
        fn,
        name,
        args.length ? [args[0]] : [undefined],
        signalOf(args[0]),
        name !== 'refreshToken',
        (value) => {
          if (name !== 'refreshToken') void dispose(value);
        },
      );
      if (generation !== epoch) return failure('closed', name);
      if (isObject(result) && result.status === 'ready' && Object.hasOwn(result, 'session')) {
        session = result.session;
        state = 'ready';
      } else if (isObject(result) && result.status === 'action-required' && isObject(result.action)) {
        state = 'action-required';
      } else {
        state = previous;
        if (
          name !== 'refreshToken' &&
          (!isObject(result) ||
            ![
              'unsupported',
              'setup-required',
              'busy',
              'aborted',
              'deadline',
              'closed',
              'source-error',
            ].includes(String(result.status)))
        )
          return failure('source-error', name, 'invalid-setup-output');
      }
      return result;
    }
    async function* stream(metric: HealthMetric, request?: unknown, external = signalOf(request)): AsyncGenerator<unknown> {
      if (!Object.hasOwn(healthGetters, metric)) throw new TypeError('Unknown health metric');
      const name = 'stream:' + metric,
        fn = streamReaders.get(metric);
      if (!fn) {
        yield failure('unsupported', name);
        return;
      }
      if (state !== 'ready') {
        yield failure('setup-required', name);
        return;
      }
      if (activeCount() >= max) {
        yield failure('busy', name);
        return;
      }
      const generation = epoch,
        slot = { abort: new AbortController(), iterator: undefined as AsyncIterator<unknown> | undefined };
      let failed = false;
      if (external?.aborted) {
        yield failure('aborted', name);
        return;
      }
      const abort = () => slot.abort.abort();
      external?.addEventListener('abort', abort, { once: true });
      openStreams.add(slot);
      try {
        const native = await invoke(
          fn,
          name,
          [request],
          slot.abort.signal,
          false,
          undefined,
          true,
          slot.abort.signal,
        );
        if (!isObject(native) || !(Symbol.asyncIterator in native)) {
          failed = true;
          slot.abort.abort();
          yield isObject(native) && typeof native.status === 'string'
            ? native
            : failure('source-error', name, 'invalid-stream');
          return;
        }
        const iterable = native as unknown as AsyncIterable<unknown>;
        slot.iterator = iterable[Symbol.asyncIterator]();
        while (generation === epoch && !slot.abort.signal.aborted) {
          const next = await invoke(
            () => slot.iterator!.next(),
            name,
            [],
            slot.abort.signal,
            false,
            undefined,
            true,
            slot.abort.signal,
          );
          if (isObject(next) && typeof next.status === 'string') {
            failed = true;
            slot.abort.abort();
            yield next;
            return;
          }
          if (!isObject(next) || (next.done !== true && !Object.hasOwn(next, 'value'))) {
            failed = true;
            slot.abort.abort();
            yield failure('source-error', name, 'invalid-stream');
            return;
          }
          if (next.done) return;
          const result = reading(metric, next.value);
          if (result.status !== 'ok') {
            failed = true;
            slot.abort.abort();
          }
          yield result;
          if (result.status !== 'ok') return;
        }
      } catch (error) {
        failed = true;
        throw error;
      } finally {
        if (failed || generation !== epoch || external?.aborted) slot.abort.abort();
        external?.removeEventListener('abort', abort);
        try {
          if (slot.iterator?.return)
            await invoke(
              () => slot.iterator!.return!(),
              'disconnect',
              [],
              undefined,
              false,
              undefined,
              true,
              slot.abort.signal,
            );
        } finally {
          slot.abort.abort();
          openStreams.delete(slot);
        }
      }
    }
    async function disconnectOnce() {
      const old = session,
        hadSession = state === 'ready';
      epoch++;
      state = 'setup-required';
      session = undefined;
      for (const c of pending) c.abort();
      for (const s of openStreams) s.abort.abort();
      if (hadSession && operation(definition.disconnect) && !closingNative) {
        closingNative = true;
        const close = async () => {
          try {
            return await Reflect.apply(definition.disconnect!, definition, [
              { source, session: old, signal: new AbortController().signal },
            ]);
          } finally {
            closingNative = false;
          }
        };
        // This one shared cleanup must run even when all command slots are occupied.
        const closed = await invoke(close, 'disconnect', [], undefined, true, undefined, true);
        if (
          isObject(closed) &&
          ['source-error', 'deadline', 'aborted', 'busy', 'closed'].includes(String(closed.status))
        )
          throw Object.assign(new Error('Health source disconnect failed'), { code: closed.status });
      }
    }
    function disconnect(): Promise<void> {
      if (disconnecting) return disconnecting;
      let resolveClose!: () => void;
      let rejectClose!: (error: unknown) => void;
      const pendingClose = new Promise<void>((resolve, reject) => {
        resolveClose = resolve;
        rejectClose = reject;
      });
      disconnecting = pendingClose;
      void disconnectOnce().then(() => {
        disconnecting = undefined;
        resolveClose();
      }, (error) => {
        disconnecting = undefined;
        rejectClose(error);
      });
      return pendingClose;
    }
    async function start(...args: unknown[]): Promise<unknown> {
      if (state === 'ready') return handle;
      if (starting && Object.is(starting.input, args[0])) return starting.promise;
      const promise = (async () => {
        const result = await control('setup', ...args);
        if (isObject(result) && result.status === 'ready') return handle;
        throw new HealthStartError(result as ConstructorParameters<typeof HealthStartError>[0]);
      })();
      const slot = { input: args[0], promise };
      if (!starting) starting = slot;
      try {
        return await promise;
      } finally {
        if (starting === slot) starting = undefined;
      }
    }
    async function command(name: string, ...args: unknown[]) {
      const label = 'command:' + name,
        fn = commands.get(name);
      if (!fn) return failure('unsupported', label);
      if (state !== 'ready') return failure('setup-required', label);
      const generation = epoch,
        result = await invoke(
          async (...values: unknown[]) => ({ value: await Reflect.apply(fn, definition, values) }),
          label,
          [args[0]],
          signalOf(args[0]),
          false,
          undefined,
          false,
          undefined,
          reservedCommands.has(name),
        );
      if (generation !== epoch) return failure('closed', label);
      if (!isObject(result) || !Object.hasOwn(result, 'value')) return result;
      if (terminalCommands.has(name)) {
        try { await disconnect(); }
        catch (error) { return safeError(error, label); }
      }
      const receivedTimeMs = clock();
      if (!Number.isSafeInteger(receivedTimeMs) || receivedTimeMs < 0)
        return failure('source-error', label, 'invalid-clock');
      return Object.freeze({ status: 'ok', source, receivedTimeMs, data: result.value });
    }
    const nativeApi = definition.api ?? Object.freeze({});
    const handle = {
      source,
      api: nativeApi,
      setup: (...a: unknown[]) => control('setup', ...a),
      start,
      command,
      beginLogin: (...a: unknown[]) => control('beginLogin', ...a),
      completeLogin: (...a: unknown[]) => control('completeLogin', ...a),
      refreshToken: (...a: unknown[]) => control('refreshToken', ...a),
      read,
      getData,
      stream,
      ...streamControls(stream),
      disconnect,
      capabilities: () =>
        Object.freeze({
          read: Object.freeze([...readers.keys()]),
          stream: Object.freeze([...streamReaders.keys()]),
          commands: Object.freeze([...commands.keys()]),
          reservedCommands: Object.freeze([...reservedCommands]),
          login: operation(definition.beginLogin),
          refresh: operation(definition.refreshToken),
        }),
      state: () => state,
    };
    for (const metric of metrics)
      Object.defineProperty(handle, healthGetters[metric], {
        value: (...args: unknown[]) => read(metric, ...args),
        enumerable: true,
      });
    Object.defineProperty(handles, handleId, { value: Object.freeze(handle), enumerable: true });
  }
  const devices = Object.freeze(handles);
  const device = <K extends keyof S>(key: K): HealthDeviceHandle<S[K]> => {
    if (!Object.hasOwn(devices, key)) throw new TypeError('Unknown health source');
    return devices[key];
  };
  return Object.freeze({
    devices,
    device,
    start<K extends keyof S>(
      key: K,
      ...args: Parameters<HealthDeviceHandle<S[K]>['setup']>
    ): Promise<HealthDeviceHandle<S[K]>> {
      return device(key).start(...args);
    },
    async close() {
      await Promise.all(Object.values(devices).map((d) => d.disconnect()));
    },
  });
}
