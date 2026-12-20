import { callbackDevice } from "../../api/callback.js";
import type {
  CallbackDeviceDefinition,
  LocalCallbacks,
  LocalReadRequest,
} from "../../api/callback.js";
import { healthAction, healthGetters, healthReading } from "../../api/index.js";
import type {
  HealthMetric,
  HealthOperationContext,
  HealthPayload,
  HealthSetupResult,
} from "../../api/types.js";
import { homeAssistantValue, entityId, fields } from "./codec.js";
import { connectHomeAssistant, homeAssistantOptions } from "./client.js";
import { HomeAssistantError } from "./types.js";
import type {
  HomeAssistantBatch,
  HomeAssistantClose,
  HomeAssistantConnection,
  HomeAssistantObservation,
  HomeAssistantOptions,
  HomeAssistantSocket,
  HomeAssistantValue,
} from "./types.js";

/** Explicit semantics supplied by the host. No device-name,unit or device-class inference. */
export type HomeAssistantBindings = Partial<
  Readonly<
    Record<Exclude<HealthMetric, "profile" | "events" | "devices">, string>
  >
>;
export type HomeAssistantDeviceOptions<
  S extends HomeAssistantSocket = HomeAssistantSocket,
> = Omit<HomeAssistantOptions<S>, "entityIds" | "accessToken" | "signal"> & {
  /** A token/provider can instead be supplied at setup. Providers are re-evaluated once per new connection. */
  readonly accessToken?: HomeAssistantOptions<S>["accessToken"];
  readonly maxBufferedReadings?: number;
  readonly maxBufferedBytes?: number;
};
export interface HomeAssistantSetup {
  readonly accessToken?: HomeAssistantOptions["accessToken"];
}
type Routes<B extends HomeAssistantBindings, S extends HomeAssistantSocket> = {
  readonly [K in keyof B]: {
    readonly select: (
      b: HomeAssistantBatch,
      c: HomeAssistantConnection<S>,
    ) => HomeAssistantValue | undefined;
    readonly start: (c: HomeAssistantConnection<S>) => void;
  };
} & {
  readonly profile: {
    readonly select: (b: HomeAssistantBatch) => HomeAssistantBatch;
    readonly start: (c: HomeAssistantConnection<S>) => void;
  };
  readonly events: {
    readonly select: (b: HomeAssistantBatch) => HomeAssistantBatch;
    readonly start: (c: HomeAssistantConnection<S>) => void;
  };
};
type Base<
  B extends HomeAssistantBindings,
  S extends HomeAssistantSocket,
> = CallbackDeviceDefinition<
  HomeAssistantSetup,
  HomeAssistantConnection<S>,
  HomeAssistantBatch,
  Routes<B, S>
>;
type Cached<B extends HomeAssistantBindings, S extends HomeAssistantSocket> = {
  readonly [
    K in keyof B as K extends HealthMetric ? (typeof healthGetters)[K] : never
  ]: (
    request: LocalReadRequest | undefined,
    context: HealthOperationContext<HomeAssistantConnection<S>>,
  ) => Promise<HealthPayload<HomeAssistantValue, HomeAssistantObservation>>;
};
export type HomeAssistantDeviceDefinition<
  B extends HomeAssistantBindings,
  S extends HomeAssistantSocket,
> = Omit<
  Base<B, S>,
  keyof Cached<B, S> | "setup" | "api" | "getProfile" | "getEvents"
> &
  Cached<B, S> & {
    readonly setup: (
      input: HomeAssistantSetup,
      context: HealthOperationContext,
    ) => Promise<HealthSetupResult<HomeAssistantConnection<S>>>;
    readonly getProfile: (
      request: LocalReadRequest | undefined,
      context: HealthOperationContext<HomeAssistantConnection<S>>,
    ) => Promise<HealthPayload<HomeAssistantBatch, HomeAssistantBatch>>;
    readonly getEvents: (
      request: LocalReadRequest | undefined,
      context: HealthOperationContext<HomeAssistantConnection<S>>,
    ) => Promise<HealthPayload<HomeAssistantBatch, HomeAssistantBatch>>;
    readonly api: Base<B, S>["api"] & {
      readonly lastCloseResult: HomeAssistantClose | undefined;
    };
  };
/** Few-line common lifecycle/getters/streams;the full native read tools and original socket remain on .api.connection().
 * Getters read the latest selected cache;streams replay that cache once and then emit changes. A replay never asserts a new acquisition.
 * One common reader per session;push-only WebSocket overflow closes instead of silently dropping changes.
 */
export function homeAssistantDevice<
  const B extends HomeAssistantBindings,
  S extends HomeAssistantSocket = HomeAssistantSocket,
>(
  bindings: B,
  input: HomeAssistantDeviceOptions<S>,
): HomeAssistantDeviceDefinition<B, S> {
  const map = fields(
      bindings,
      Object.keys(healthGetters).filter(
        (k) => !["profile", "events", "devices"].includes(k),
      ),
    ),
    names = Object.keys(map);
  if (!names.length) throw new HomeAssistantError("input");
  for (const v of Object.values(map)) entityId(v);
  const o = fields(input, [
      "url",
      "accessToken",
      "targetUserId",
      "connectionId",
      "allowInsecureLocal",
      "expectedUserId",
      "socketFactory",
      "clock",
      "operationTimeoutMs",
      "closeTimeoutMs",
      "maxMessageBytes",
      "maxCacheBytes",
      "maxPendingRequests",
      "maxPendingBatches",
      "maxBufferedReadings",
      "maxBufferedBytes",
    ]),
    entityIds = [...new Set(Object.values(map) as string[])];
  const { maxBufferedReadings, maxBufferedBytes, ...native } = o;
  // Validate the pinned connection before setup;the placeholder never reaches the wire.
  const checked = homeAssistantOptions({
    ...native,
    entityIds,
    accessToken: o.accessToken ?? "setup-required",
  } as unknown as HomeAssistantOptions<S>);
  let callbacks: LocalCallbacks<HomeAssistantBatch> | undefined,
    lastCloseResult: HomeAssistantClose | undefined,
    activeSelect: ((batch: HomeAssistantBatch) => unknown) | undefined;
  const route = (select: (batch: HomeAssistantBatch) => unknown) => ({
    select,
    start(connection: HomeAssistantConnection<S>) {
      activeSelect = select;
      void callbacks!.push(connection.snapshot()).catch(() => {});
    },
    stop() {
      activeSelect = undefined;
    },
  });
  const routes: Record<string, unknown> = {
    profile: route((b) => b),
    events: route((b) => b),
  };
  for (const [metric, id] of Object.entries(map))
    routes[metric] = route((b: HomeAssistantBatch) => {
      const obs = b.observations.find((v) => v.entityId === id);
      return obs ? homeAssistantValue(obs) : undefined;
    });
  const base = callbackDevice<
    HomeAssistantSetup,
    HomeAssistantConnection<S>,
    HomeAssistantBatch,
    Routes<B, S>
  >({
    id: "home-assistant",
    transport: "websocket",
    bufferWhileIdle: false,
    maxBufferedReadings: maxBufferedReadings as number | undefined,
    maxBufferedBytes: maxBufferedBytes as number | undefined,
    routes: routes as Routes<B, S>,
    retainedBytes: (b) => b.retainedBytes,
    async connect(setup, cb, signal) {
      callbacks = cb;
      activeSelect = undefined;
      lastCloseResult = undefined;
      try {
        const c = await connectHomeAssistant(
          {
            ...checked,
            accessToken:
              o.accessToken === undefined
                ? setup.accessToken!
                : checked.accessToken,
            signal,
          },
          {
            filter: (b) => !!activeSelect && activeSelect(b) !== undefined,
            push: cb.push,
            fail: cb.fail,
          },
        );
        return Object.freeze({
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
      } catch (error) {
        if (error instanceof HomeAssistantError)
          lastCloseResult = error.closeResult;
        throw error;
      }
    },
  });
  const cached: Record<string, unknown> = {};
  function connection(request: LocalReadRequest | undefined) {
    fields(request ?? {}, ["signal"]);
    if (request?.signal?.aborted) throw new HomeAssistantError("closed");
    return base.api.connection();
  }
  for (const [metric, id] of Object.entries(map))
    cached[healthGetters[metric as HealthMetric]] = async (
      request: LocalReadRequest | undefined,
    ) => {
      const obs = connection(request).entity(id as string);
      return healthReading(homeAssistantValue(obs), obs);
    };
  const cache = async (request: LocalReadRequest | undefined) => {
    const batch = connection(request).snapshot();
    return healthReading(batch);
  };
  return Object.freeze({
    ...base,
    ...cached,
    getProfile: cache,
    getEvents: cache,
    api: Object.freeze({
      ...base.api,
      get lastCloseResult() {
        return lastCloseResult;
      },
    }),
    async setup(setup: HomeAssistantSetup, context: HealthOperationContext) {
      const s = fields(setup, ["accessToken"]);
      if (s.accessToken !== undefined && o.accessToken !== undefined)
        throw new HomeAssistantError("input");
      if (o.accessToken === undefined && s.accessToken === undefined)
        return healthAction({
          kind: "token",
          description:
            "Supply a Home Assistant long-lived access token or a host-owned token provider for this selected server. The host owns login,refresh and user consent.",
        });
      return base.setup(
        s as HomeAssistantSetup,
        context as HealthOperationContext<HomeAssistantConnection<S>>,
      );
    },
  }) as unknown as HomeAssistantDeviceDefinition<B, S>;
}
