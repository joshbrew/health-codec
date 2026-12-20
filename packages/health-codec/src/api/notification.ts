import {
  callbackDevice,
  type LocalCallbacks,
  type LocalConnection,
  type CallbackDeviceDefinition,
} from "./callback.js";
import type { HealthMetric } from "./types.js";
/** Host-selected notification source. No radio discovery, SDK configuration or transport is synthesized. */
export interface NotificationConnection extends LocalConnection {
  start?(): unknown | Promise<unknown>;
  stop?(): unknown | Promise<unknown>;
}
export interface NotificationSourceOptions<
  Input,
  C extends NotificationConnection,
> {
  readonly id?: string;
  readonly transport?: string;
  /** Supply complete notification boundaries; await push for credit where possible. Callback-only sources must handle rejected pushes. */
  readonly connect: (
    input: Input,
    callbacks: LocalCallbacks<Uint8Array>,
    signal: AbortSignal,
  ) => Promise<C>;
  readonly maxBufferedReadings?: number;
  readonly maxBufferedBytes?: number;
}
export interface NotificationDecoder<R, Stats = undefined> {
  decode(bytes: Uint8Array): R;
  reset?(): void;
  stats?(): Stats;
}
export type NotificationSelection<R> = Partial<
  Record<HealthMetric, (reading: R) => unknown>
>;
export type NotificationSelected<F, R> = F extends (reading: R) => infer Output
  ? Output
  : never;
export type NotificationNativeStop<C> = C extends { stop: () => infer Output }
  ? Awaited<Output>
  : C extends { stop?: () => infer Output }
    ? Awaited<Output> | undefined
    : undefined;
export type NotificationRoutes<C, R, Selection, Stats> = {
  [K in keyof Selection]: {
    select: (r: R) => NotificationSelected<Selection[K], R>;
    start: (c: C) => Promise<void>;
    stop: (
      c: C,
    ) => Promise<{
      native: NotificationNativeStop<C>;
      decoder: Stats | undefined;
    }>;
  };
};
/** Internal shared callback lifecycle for independently decoded, host-owned notification sources. */
export function notificationDevice<
  Input,
  C extends NotificationConnection,
  R,
  Routes extends NotificationSelection<R>,
  Stats = undefined,
>(
  id: string,
  options: NotificationSourceOptions<Input, C>,
  createDecoder: () => NotificationDecoder<R, Stats>,
  select: Routes,
): CallbackDeviceDefinition<
  Input,
  C,
  R,
  NotificationRoutes<C, R, Routes, Stats>
> {
  options = { ...options };
  if (typeof options.connect !== "function")
    throw new TypeError("Notification source requires connect");
  const states = new WeakMap<
    C,
    { decoder: NotificationDecoder<R, Stats>; active: boolean }
  >();
  type RouteMap = NotificationRoutes<C, R, Routes, Stats>;
  const routes = Object.fromEntries(
    Object.entries(select).map(([metric, project]) => [
      metric,
      {
        select: project,
        async start(c: C) {
          const state = states.get(c);
          if (!state) throw new Error("Notification source closed");
          state.decoder.reset?.();
          state.active = true;
          try {
            await c.start?.();
          } catch (error) {
            state.active = false;
            throw error;
          }
        },
        async stop(c: C) {
          const state = states.get(c);
          if (state) state.active = false;
          const native = await c.stop?.();
          return { native, decoder: state?.decoder.stats?.() };
        },
      },
    ]),
  ) as RouteMap;
  return callbackDevice<Input, C, R, RouteMap>({
    id: options.id ?? id,
    transport: options.transport ?? "host-notification",
    bufferWhileIdle: false,
    maxBufferedReadings: options.maxBufferedReadings,
    maxBufferedBytes: options.maxBufferedBytes,
    // Decoder outputs are fixed-format and <8KiB including all backing arrays; this conservative bound includes metadata.
    retainedBytes: () => 8192,
    routes,
    async connect(input, callbacks, signal) {
      const state = { decoder: createDecoder(), active: false };
      const stopWithError = (error: unknown) => {
        state.active = false;
        callbacks.fail(error);
      };
      const fail = (error: unknown): never => {
        stopWithError(error);
        throw error;
      };
      const c = await options.connect(
        input,
        {
          push(bytes) {
            if (!state.active) return Promise.resolve();
            try {
              return callbacks.push(state.decoder.decode(bytes)).catch(fail);
            } catch (error) {
              stopWithError(error);
              return Promise.reject(error);
            }
          },
          fail: stopWithError,
        },
        signal,
      );
      states.set(c, state);
      return c;
    },
  });
}
