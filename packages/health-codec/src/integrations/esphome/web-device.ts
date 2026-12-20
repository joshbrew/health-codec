import {
  healthGetters,
  healthAction,
  healthReady,
  healthReading,
} from "../../api/index.js";
import type {
  HealthMetric,
  HealthOperationContext,
  HealthPayload,
  HealthSetupResult,
} from "../../api/types.js";
import { createEsphomeWebClient, webOptionKeys } from "./web-client.js";
import { EsphomeWebError as E } from "./web-types.js";
import type {
  EsphomeWebEntity,
  EsphomeWebEntities,
  EsphomeWebClient,
  EsphomeWebOptions,
  EsphomeWebRequest,
  EsphomeWebRaw,
  EsphomeWebResult,
  EsphomeWebAuthorization,
  EsphomeWebClose,
} from "./web-types.js";
import type { EsphomeWebState } from "./web-schema.js";
import { selectors, fields, baseUrl, text } from "./web-codec.js";
export type EsphomeWebBindings = Partial<
  Readonly<
    Record<
      Exclude<HealthMetric, "profile" | "events" | "devices">,
      EsphomeWebEntity
    >
  >
>;
export interface EsphomeWebSetup {
  readonly authorization?: EsphomeWebAuthorization;
  /** False yields setup guidance without connecting. Clear it after web_server is enabled;this does not flash firmware. */ readonly webServerReady?: boolean;
}
export interface EsphomeWebSession<
  B extends EsphomeWebEntities,
  F extends typeof fetch,
> {
  readonly client: EsphomeWebClient<B, F>;
  readonly closed: boolean;
  close(): Promise<EsphomeWebClose>;
}
type EntitiesOf<B> = {
  readonly [K in keyof B]-?: Extract<B[K], EsphomeWebEntity>;
};
type Profile<B extends EsphomeWebEntities> = {
  readonly [K in keyof B]: EsphomeWebResult<B[K]["domain"]>;
};
export type EsphomeWebDeviceDefinition<
  B extends EsphomeWebEntities,
  F extends typeof fetch,
> = {
  readonly id: "esphome-web";
  readonly transport: "http";
  readonly setup: (
    input: EsphomeWebSetup,
    context: HealthOperationContext,
  ) => Promise<HealthSetupResult<EsphomeWebSession<B, F>>>;
  readonly disconnect: (
    context: HealthOperationContext<EsphomeWebSession<B, F>>,
  ) => Promise<void>;
  readonly getProfile: (
    request: EsphomeWebRequest | undefined,
    context: HealthOperationContext<EsphomeWebSession<B, F>>,
  ) => Promise<HealthPayload<Profile<B>, Profile<B>>>;
  readonly api: {
    connection(): EsphomeWebSession<B, F>;
    readonly lastCloseResult: EsphomeWebClose | undefined;
  };
} & {
  readonly [
    K in keyof B as K extends HealthMetric ? (typeof healthGetters)[K] : never
  ]: (
    request: EsphomeWebRequest | undefined,
    context: HealthOperationContext<EsphomeWebSession<B, F>>,
  ) => Promise<HealthPayload<EsphomeWebState<B[K]["domain"]>, EsphomeWebRaw>>;
};
/** One canonical common setup/getters/profile/disconnect workflow. Native chosen-domain tools/fetch remain on .api.connection().client;no polling stream is invented. */
export function esphomeWebDevice<
  const B extends EsphomeWebBindings,
  F extends typeof fetch = typeof fetch,
>(
  bindings: B,
  input: Omit<EsphomeWebOptions<F>, "signal">,
): EsphomeWebDeviceDefinition<EntitiesOf<B>, F> {
  const map = selectors(
      fields(
        bindings,
        Object.keys(healthGetters).filter(
          (k) => !["profile", "events", "devices"].includes(k),
        ),
      ) as EsphomeWebEntities,
    ) as unknown as EntitiesOf<B>,
    o = fields(
      input,
      webOptionKeys.filter((k) => k !== "signal"),
    );
  baseUrl(o.url as string, o.allowInsecureLocal as boolean);
  text(o.targetUserId);
  text(o.connectionId);
  let current: EsphomeWebSession<EntitiesOf<B>, F> | undefined,
    lastCloseResult: EsphomeWebClose | undefined,
    opening = false;
  const active = (
    context: HealthOperationContext<EsphomeWebSession<EntitiesOf<B>, F>>,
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
  const request = (
    input: EsphomeWebRequest | undefined,
    signal: AbortSignal,
  ) => {
    const q = fields(input ?? {}, ["detail", "signal"]);
    if (q.signal !== undefined && !(q.signal instanceof AbortSignal))
      throw new E("input");
    return {
      ...q,
      signal: q.signal
        ? AbortSignal.any([signal, q.signal as AbortSignal])
        : signal,
    } as EsphomeWebRequest;
  };
  const readers: Record<string, unknown> = {};
  for (const metric of Object.keys(map))
    readers[healthGetters[metric as HealthMetric]] = async (
      q: EsphomeWebRequest | undefined,
      c: HealthOperationContext<EsphomeWebSession<EntitiesOf<B>, F>>,
    ) => {
      const r = await active(c).getEntity(
        metric as keyof EntitiesOf<B> & string,
        request(q, c.signal),
      );
      return healthReading(r.data, r.raw);
    };
  return Object.freeze({
    id: "esphome-web",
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
    async setup(input: EsphomeWebSetup, context: HealthOperationContext) {
      const s = fields(input, ["authorization", "webServerReady"]);
      if (
        s.webServerReady !== undefined &&
        typeof s.webServerReady !== "boolean"
      )
        throw new E("input");
      if (s.webServerReady === false)
        return healthAction({
          kind: "native-permission",
          description:
            "Enable ESPHome web_server on the selected firmware and authorize this app origin/network route. Supply exact current entity/sub-device names;no firmware is flashed by this library. Clear webServerReady:false when ready.",
        });
      if (opening || (current && !current.closed)) throw new E("capacity");
      if (s.authorization !== undefined && o.authorization !== undefined)
        throw new E("input");
      opening = true;
      lastCloseResult = undefined;
      const life = new AbortController(),
        signal = AbortSignal.any([context.signal, life.signal]);
      let client: EsphomeWebClient<EntitiesOf<B>, F> | undefined;
      try {
        client = createEsphomeWebClient(map, {
          ...o,
          ...(s.authorization === undefined
            ? {}
            : { authorization: s.authorization }),
          signal,
        } as unknown as EsphomeWebOptions<F>);
        const native = client,
          session = Object.freeze({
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
        await native.getEntity(
          Object.keys(map)[0] as keyof EntitiesOf<B> & string,
          { detail: "all", signal },
        );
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
      context: HealthOperationContext<EsphomeWebSession<EntitiesOf<B>, F>>,
    ) {
      if (current === context.session) await current!.close();
    },
    async getProfile(
      q: EsphomeWebRequest | undefined,
      c: HealthOperationContext<EsphomeWebSession<EntitiesOf<B>, F>>,
    ) {
      const r = await active(c).getAll(request(q, c.signal));
      return healthReading(r);
    },
  }) as unknown as EsphomeWebDeviceDefinition<EntitiesOf<B>, F>;
}
