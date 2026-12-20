import { callbackDevice } from "../../api/callback.js";
import type {
  CallbackDeviceDefinition,
  LocalCallbacks,
  LocalReadRequest,
} from "../../api/callback.js";
import { healthAction, healthReading, healthGetters } from "../../api/index.js";
import type {
  HealthMetric,
  HealthOperationContext,
  HealthSetupResult,
  HealthPayload,
} from "../../api/types.js";
import { EsphomeWebError as E } from "./web-types.js";
import type {
  EsphomeWebEntities,
  EsphomeWebEntity,
  EsphomeWebClose,
} from "./web-types.js";
import type { EsphomeWebState } from "./web-schema.js";
import type { EsphomeWebSetup, EsphomeWebBindings } from "./web-device.js";
import type {
  EsphomeStreamOptions,
  EsphomeStreamConnection,
  EsphomeStreamEvent,
  EsphomeStreamSnapshot,
  EsphomeStateEvent,
} from "./event-types.js";
import { connectEsphomeEvents, eventOptionKeys } from "./events.js";
import { fields, selectors, baseUrl, text } from "./web-codec.js";
type MapOf<B> = { readonly [K in keyof B]-?: Extract<B[K], EsphomeWebEntity> };
type Reading<B extends EsphomeWebEntities, L extends boolean> =
  EsphomeStreamEvent<B, L> | EsphomeStreamSnapshot<B>;
type Routes<
  B extends EsphomeWebEntities,
  F extends typeof fetch,
  L extends boolean,
> = {
  readonly [K in keyof B]: {
    readonly select: (
      r: Reading<B, L>,
      c: EsphomeStreamConnection<B, F, L>,
    ) => EsphomeWebState<B[K]["domain"]> | undefined;
  };
} & {
  readonly events: {
    readonly select: (r: Reading<B, L>) => readonly EsphomeStreamEvent<B, L>[];
  };
  readonly profile: {
    readonly select: (
      r: Reading<B, L>,
      c: EsphomeStreamConnection<B, F, L>,
    ) => EsphomeStreamSnapshot<B>;
  };
};
type Base<
  B extends EsphomeWebEntities,
  F extends typeof fetch,
  L extends boolean,
> = CallbackDeviceDefinition<
  EsphomeWebSetup,
  EsphomeStreamConnection<B, F, L>,
  Reading<B, L>,
  Routes<B, F, L>
>;
type Cached<
  B extends EsphomeWebEntities,
  F extends typeof fetch,
  L extends boolean,
> = {
  readonly [
    K in keyof B as K extends HealthMetric ? (typeof healthGetters)[K] : never
  ]: (
    request: LocalReadRequest | undefined,
    c: HealthOperationContext<EsphomeStreamConnection<B, F, L>>,
  ) => Promise<
    HealthPayload<
      EsphomeWebState<B[K]["domain"]>,
      EsphomeStateEvent<B[K]["domain"], K & string>
    >
  >;
};
export type EsphomeEventDeviceDefinition<
  B extends EsphomeWebEntities,
  F extends typeof fetch,
  L extends boolean,
> = Omit<
  Base<B, F, L>,
  keyof Cached<B, F, L> | "setup" | "api" | "getProfile" | "getEvents"
> &
  Cached<B, F, L> & {
    readonly setup: (
      input: EsphomeWebSetup,
      c: HealthOperationContext,
    ) => Promise<HealthSetupResult<EsphomeStreamConnection<B, F, L>>>;
    readonly getProfile: (
      request: LocalReadRequest | undefined,
      c: HealthOperationContext<EsphomeStreamConnection<B, F, L>>,
    ) => Promise<
      HealthPayload<EsphomeStreamSnapshot<B>, EsphomeStreamSnapshot<B>>
    >;
    readonly getEvents: (
      request: LocalReadRequest | undefined,
      c: HealthOperationContext<EsphomeStreamConnection<B, F, L>>,
    ) => Promise<
      HealthPayload<
        readonly EsphomeStreamEvent<B, L>[],
        EsphomeStreamSnapshot<B>
      >
    >;
    readonly api: Base<B, F, L>["api"] & {
      readonly lastCloseResult: EsphomeWebClose | undefined;
    };
  };
export type EsphomeEventDeviceOptions<
  F extends typeof fetch = typeof fetch,
  L extends boolean = false,
> = Omit<EsphomeStreamOptions<F, L>, "signal"> & {
  readonly maxBufferedReadings?: number;
  readonly maxBufferedBytes?: number;
};
/** Familiar cached getters and bounded common streams;full native selected state/config/ping/SSE/fetch tools stay on .api.connection(). No GET polling,EventSource auto-retry or native TCP backend is installed. */
export function esphomeEventDevice<
  const B extends EsphomeWebBindings,
  F extends typeof fetch = typeof fetch,
  const L extends boolean = false,
>(
  bindings: B,
  input: EsphomeEventDeviceOptions<F, L>,
): EsphomeEventDeviceDefinition<MapOf<B>, F, L> {
  type M = MapOf<B>;
  type C = EsphomeStreamConnection<M, F, L>;
  type R = Reading<M, L>;
  const map = selectors(
      fields(
        bindings,
        Object.keys(healthGetters).filter(
          (k) => !["events", "profile", "devices"].includes(k),
        ),
      ) as EsphomeWebEntities,
    ) as unknown as M,
    o = fields(input, [
      ...eventOptionKeys.filter((k) => k !== "signal"),
      "maxBufferedReadings",
      "maxBufferedBytes",
    ]),
    { maxBufferedReadings, maxBufferedBytes, ...native } = o;
  baseUrl(o.url as string, o.allowInsecureLocal as boolean);
  text(o.targetUserId);
  text(o.connectionId);
  let callbacks: LocalCallbacks<R> | undefined,
    activeSelect: ((r: R, c: C) => unknown) | undefined,
    connection: C | undefined,
    lastCloseResult: EsphomeWebClose | undefined;
  const route = (select: (r: R, c: C) => unknown) => ({
      select,
      start(c: C) {
        activeSelect = select;
        void callbacks!.push(c.snapshot()).catch(() => {});
      },
      stop() {
        activeSelect = undefined;
      },
    }),
    routes: Record<string, unknown> = {
      events: route((r) => (r.kind === "cache-replay" ? r.events : [r])),
      profile: route((_r, c) => c.snapshot()),
    };
  for (const key of Object.keys(map))
    routes[key] = route((r) => {
      const state =
        r.kind === "cache-replay"
          ? r.entities[key as keyof M]
          : r.kind === "state" && r.key === key
            ? r
            : undefined;
      return state?.data;
    });
  const base = callbackDevice<EsphomeWebSetup, C, R, Routes<M, F, L>>({
    id: "esphome-events",
    transport: "sse",
    bufferWhileIdle: false,
    maxBufferedReadings: maxBufferedReadings as number | undefined,
    maxBufferedBytes: maxBufferedBytes as number | undefined,
    routes: routes as Routes<M, F, L>,
    retainedBytes: (r) =>
      r.kind === "cache-replay" ? r.retainedBytes : r.raw.retainedBytes,
    async connect(setup, cb, signal) {
      callbacks = cb;
      connection = undefined;
      activeSelect = undefined;
      lastCloseResult = undefined;
      const c = await connectEsphomeEvents(
        map,
        {
          ...native,
          ...(setup.authorization === undefined
            ? {}
            : { authorization: setup.authorization }),
          signal,
        } as unknown as EsphomeStreamOptions<F, L>,
        {
          filter: (r) =>
            !!connection &&
            !!activeSelect &&
            activeSelect(r, connection) !== undefined,
          push: cb.push,
          fail: cb.fail,
        },
      );
      connection = Object.freeze({
        ...c,
        get closed() {
          return c.closed;
        },
        get closeResult() {
          return c.closeResult;
        },
        async close() {
          const result = await c.close();
          lastCloseResult = result;
          return result;
        },
      });
      return connection;
    },
  });
  const signal = (
      request: LocalReadRequest | undefined,
      c: HealthOperationContext<C>,
    ) => {
      const q = fields(request ?? {}, ["signal"]);
      if (q.signal !== undefined && !(q.signal instanceof AbortSignal))
        throw new E("input");
      if (c.signal.aborted) throw new E("closed");
      return q.signal
        ? AbortSignal.any([c.signal, q.signal as AbortSignal])
        : c.signal;
    },
    readers: Record<string, unknown> = {};
  for (const key of Object.keys(map))
    readers[healthGetters[key as HealthMetric]] = async (
      request: LocalReadRequest | undefined,
      c: HealthOperationContext<C>,
    ) => {
      const r = await base.api
        .connection()
        .current(key as keyof M & string, { signal: signal(request, c) });
      return healthReading(r.data, r);
    };
  const snap = (
    request: LocalReadRequest | undefined,
    c: HealthOperationContext<C>,
  ) => {
    if (signal(request, c).aborted) throw new E("closed");
    return base.api.connection().snapshot();
  };
  return Object.freeze({
    ...base,
    ...readers,
    api: Object.freeze({
      ...base.api,
      get lastCloseResult() {
        return lastCloseResult;
      },
    }),
    async setup(input: EsphomeWebSetup, c: HealthOperationContext) {
      const s = fields(input, ["authorization", "webServerReady"]);
      if (
        s.webServerReady !== undefined &&
        typeof s.webServerReady !== "boolean"
      )
        throw new E("input");
      if (s.authorization !== undefined && o.authorization !== undefined)
        throw new E("input");
      if (s.webServerReady === false)
        return healthAction({
          kind: "native-permission",
          description:
            "Enable ESPHome web_server/events on the selected firmware and authorize this origin/network route. Logs require explicit includeLogs and firmware expose_log. No firmware/configuration is changed by this library.",
        });
      return base.setup(s as EsphomeWebSetup, c as HealthOperationContext<C>);
    },
    async getProfile(
      request: LocalReadRequest | undefined,
      c: HealthOperationContext<C>,
    ): Promise<
      HealthPayload<EsphomeStreamSnapshot<M>, EsphomeStreamSnapshot<M>>
    > {
      const snapshot = snap(request, c);
      return healthReading(snapshot);
    },
    async getEvents(
      request: LocalReadRequest | undefined,
      c: HealthOperationContext<C>,
    ): Promise<
      HealthPayload<
        readonly EsphomeStreamEvent<M, L>[],
        EsphomeStreamSnapshot<M>
      >
    > {
      const snapshot = snap(request, c);
      return healthReading(snapshot.events, snapshot);
    },
  }) as unknown as EsphomeEventDeviceDefinition<M, F, L>;
}
