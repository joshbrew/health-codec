import {
  healthAction,
  healthReading,
  healthReady,
  healthGetters,
} from "../../api/index.js";
import type {
  HealthMetric,
  HealthOperationContext,
  HealthPayload,
  HealthSetupResult,
} from "../../api/types.js";
import type { HomeAssistantState, HomeAssistantConfig } from "./types.js";
import { createHomeAssistantRestClient } from "./rest-client.js";
import { HomeAssistantRestError as E } from "./rest-types.js";
import type {
  HomeAssistantRestOptions,
  HomeAssistantRestClient,
  HomeAssistantRestClose,
  HomeAssistantHistoryQuery,
  HomeAssistantHistoryRow,
  HomeAssistantHistoryState,
  HomeAssistantRestRaw,
  HomeAssistantRequest,
  HomeAssistantRange,
  HomeAssistantLogbookEntry,
} from "./rest-types.js";
import { fields, entityId, text, range } from "./rest-validation.js";
import { httpKeys, homeAssistantHttpBase } from "./rest-http.js";
export type HomeAssistantRestBindings = Partial<
  Readonly<
    Record<Exclude<HealthMetric, "events" | "profile" | "devices">, string>
  >
>;
export type HomeAssistantRestDeviceOptions<
  F extends typeof fetch = typeof fetch,
> = Omit<
  HomeAssistantRestOptions<F>,
  "entityIds" | "accessToken" | "signal"
> & { readonly accessToken?: HomeAssistantRestOptions["accessToken"] };
export interface HomeAssistantRestSetup {
  readonly accessToken?: HomeAssistantRestOptions["accessToken"];
}
export type HomeAssistantRestReadRequest = HomeAssistantRequest &
  (
    | { readonly mode?: "current" }
    | ({ readonly mode: "history" } & Omit<
        HomeAssistantHistoryQuery<boolean>,
        "entityIds"
      >)
  );
export type HomeAssistantRestSelection =
  | {
      readonly kind: "current";
      readonly entityId: string;
      readonly record: HomeAssistantState;
    }
  | {
      readonly kind: "history";
      readonly entityId: string;
      readonly records: readonly HomeAssistantHistoryRow<boolean>[];
    };
export interface HomeAssistantRestSession<
  F extends typeof fetch = typeof fetch,
> {
  readonly client: HomeAssistantRestClient<F>;
  readonly closed: boolean;
  close(): Promise<HomeAssistantRestClose>;
}
type Readers<B extends HomeAssistantRestBindings, F extends typeof fetch> = {
  readonly [
    K in keyof B as K extends HealthMetric ? (typeof healthGetters)[K] : never
  ]: (
    request: HomeAssistantRestReadRequest | undefined,
    context: HealthOperationContext<HomeAssistantRestSession<F>>,
  ) => Promise<
    HealthPayload<
      HomeAssistantRestSelection,
      HomeAssistantRestRaw<
        | HomeAssistantState
        | readonly (readonly HomeAssistantHistoryRow<boolean>[])[]
      >
    >
  >;
};
export type HomeAssistantRestDeviceDefinition<
  B extends HomeAssistantRestBindings,
  F extends typeof fetch,
> = Readers<B, F> & {
  readonly id: "home-assistant-rest";
  readonly transport: "http";
  readonly setup: (
    input: HomeAssistantRestSetup,
    context: HealthOperationContext,
  ) => Promise<HealthSetupResult<HomeAssistantRestSession<F>>>;
  readonly disconnect: (
    context: HealthOperationContext<HomeAssistantRestSession<F>>,
  ) => Promise<void>;
  readonly getProfile: (
    request: HomeAssistantRequest | undefined,
    context: HealthOperationContext<HomeAssistantRestSession<F>>,
  ) => Promise<
    HealthPayload<
      HomeAssistantConfig,
      HomeAssistantRestRaw<HomeAssistantConfig>
    >
  >;
  readonly getEvents: (
    request: HomeAssistantRange,
    context: HealthOperationContext<HomeAssistantRestSession<F>>,
  ) => Promise<
    HealthPayload<
      readonly HomeAssistantLogbookEntry[],
      HomeAssistantRestRaw<readonly HomeAssistantLogbookEntry[]>
    >
  >;
  readonly api: {
    connection(): HomeAssistantRestSession<F>;
    readonly lastCloseResult: HomeAssistantRestClose | undefined;
  };
};
/** Demand-driven current/history common getters. No repeated polling stream or WebSocket dependency is advertised. */
export function homeAssistantRestDevice<
  const B extends HomeAssistantRestBindings,
  F extends typeof fetch = typeof fetch,
>(
  bindings: B,
  input: HomeAssistantRestDeviceOptions<F>,
): HomeAssistantRestDeviceDefinition<B, F> {
  const map = fields(
    bindings,
    Object.keys(healthGetters).filter(
      (k) => !["events", "profile", "devices"].includes(k),
    ),
  );
  if (!Object.keys(map).length) throw new E("input");
  for (const id of Object.values(map)) entityId(id);
  const o = fields(input, [
    ...httpKeys.filter((k) => k !== "signal"),
    "accessToken",
    "targetUserId",
    "connectionId",
    "allowContextLogbook",
  ]);
  homeAssistantHttpBase(o.url as string, o.allowInsecureLocal as boolean);
  text(o.targetUserId);
  text(o.connectionId);
  if (o.accessToken !== undefined && typeof o.accessToken !== "function")
    text(o.accessToken, 16384);
  const ids = [...new Set(Object.values(map) as string[])];
  let current: HomeAssistantRestSession<F> | undefined,
    lastCloseResult: HomeAssistantRestClose | undefined,
    opening = false;
  const active = (
    context: HealthOperationContext<HomeAssistantRestSession<F>>,
  ) => {
    if (
      !current ||
      current.closed ||
      current !== context.session ||
      context.signal.aborted
    )
      throw new E("closed");
    return current.client;
  };
  const readers: Record<string, unknown> = {};
  for (const [metric, id] of Object.entries(map))
    readers[healthGetters[metric as HealthMetric]] = async (
      request: HomeAssistantRestReadRequest | undefined,
      context: HealthOperationContext<HomeAssistantRestSession<F>>,
    ) => {
      const q = fields(request ?? {}, [
          "mode",
          "start",
          "end",
          "minimalResponse",
          "noAttributes",
          "significantChangesOnly",
          "skipInitialState",
          "signal",
        ]),
        client = active(context),
        signal = context.signal;
      if (q.signal !== undefined && !(q.signal instanceof AbortSignal))
        throw new E("input");
      if ((q.signal as AbortSignal | undefined)?.aborted) throw new E("closed");
      const signals = q.signal
        ? AbortSignal.any([signal, q.signal as AbortSignal])
        : signal;
      if (q.mode === undefined || q.mode === "current") {
        if (Object.keys(q).some((k) => !["mode", "signal"].includes(k)))
          throw new E("input");
        const r = await client.getState(id as string, { signal: signals });
        return healthReading(
          { kind: "current", entityId: id, record: r.data },
          r.raw,
        );
      }
      if (q.mode !== "history") throw new E("input");
      const { mode, ...history } = q,
        r = await client.history({
          ...history,
          entityIds: [id as string],
          signal: signals,
        } as unknown as HomeAssistantHistoryQuery<boolean>);
      return healthReading(
        { kind: "history", entityId: id, records: r.data[0] ?? [] },
        r.raw,
      );
    };
  return Object.freeze({
    id: "home-assistant-rest",
    transport: "http",
    ...readers,
    api: Object.freeze({
      connection() {
        if (!current || current.closed) throw new E("closed");
        return current;
      },
      get lastCloseResult() {
        return lastCloseResult;
      },
    }),
    async setup(
      input: HomeAssistantRestSetup,
      context: HealthOperationContext,
    ) {
      const s = fields(input, ["accessToken"]);
      if (opening || (current && !current.closed)) throw new E("capacity");
      if (s.accessToken !== undefined && o.accessToken !== undefined)
        throw new E("input");
      const token = o.accessToken ?? s.accessToken;
      if (token === undefined)
        return healthAction({
          kind: "token",
          description:
            "Supply a Home Assistant access token or host-owned token provider for this fixed server. Use the optional native auth client for explicit code exchange/refresh;keep callback state,consent and credential storage in your host.",
        });
      opening = true;
      lastCloseResult = undefined;
      const life = new AbortController(),
        signal = AbortSignal.any([context.signal, life.signal]);
      let client: HomeAssistantRestClient<F> | undefined;
      try {
        client = createHomeAssistantRestClient({
          ...o,
          accessToken: token,
          entityIds: ids,
          signal,
        } as unknown as HomeAssistantRestOptions<F>);
        const native = client;
        const session: HomeAssistantRestSession<F> = Object.freeze({
          client: native,
          get closed() {
            return native.closed;
          },
          async close() {
            life.abort();
            const result = await native.close();
            lastCloseResult = result;
            return result;
          },
        });
        await native.status({ signal });
        if (signal.aborted) throw new E("closed");
        current = session;
        return healthReady(session);
      } catch (error) {
        life.abort();
        if (client) lastCloseResult = await client.close();
        throw error;
      } finally {
        opening = false;
      }
    },
    async disconnect(
      context: HealthOperationContext<HomeAssistantRestSession<F>>,
    ) {
      if (current === context.session) await current!.close();
    },
    async getProfile(
      request: HomeAssistantRequest | undefined,
      context: HealthOperationContext<HomeAssistantRestSession<F>>,
    ) {
      const q = fields(request ?? {}, ["signal"]);
      if (q.signal !== undefined && !(q.signal instanceof AbortSignal))
        throw new E("input");
      const r = await active(context).getConfig({
        signal: q.signal
          ? AbortSignal.any([context.signal, q.signal as AbortSignal])
          : context.signal,
      });
      return healthReading(r.data, r.raw);
    },
    async getEvents(
      request: HomeAssistantRange,
      context: HealthOperationContext<HomeAssistantRestSession<F>>,
    ) {
      const q = fields(request, ["start", "end", "signal"]);
      if (q.signal !== undefined && !(q.signal instanceof AbortSignal))
        throw new E("input");
      const r = await active(context).logbook({
        ...range(q.start, q.end),
        entityIds: ids,
        signal: q.signal
          ? AbortSignal.any([context.signal, q.signal as AbortSignal])
          : context.signal,
      });
      return healthReading(r.data, r.raw);
    },
  }) as HomeAssistantRestDeviceDefinition<B, F>;
}
