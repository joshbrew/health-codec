import { healthReading } from "./index.js";
import { healthGetters } from "./types.js";
import type {
  HealthMetric as CommonMetric,
  HealthOperationContext,
  HealthPayload,
} from "./types.js";
import { nativeHealthDevice, readNativeHealthPage } from "./native-health.js";
import { checkMetric } from "../local/health/catalog.js";
import type {
  createHealthConnect,
  createHealthKit,
} from "../local/health/client.js";
import type {
  HealthMetric,
  HealthHistoryPage,
  HealthProvider,
  HealthClientOptions,
  HistoryOptions,
} from "../local/health/types.js";
export type HealthStoreClient =
  ReturnType<typeof createHealthConnect> | ReturnType<typeof createHealthKit>;
export type HealthStoreProviderClient<P extends HealthProvider> =
  P extends "healthkit"
    ? ReturnType<typeof createHealthKit>
    : ReturnType<typeof createHealthConnect>;
export type HealthStoreProfileOptions<
  P extends HealthProvider = HealthProvider,
> = Omit<HealthClientOptions, "originAppIds"> & {
  readonly provider: P;
  readonly originAppIds: readonly string[];
};
export type HealthStoreRoutes = Partial<
  Record<
    Exclude<CommonMetric, "profile">,
    HealthMetric | readonly [HealthMetric, ...HealthMetric[]]
  >
>;
type RouteMetric<V> = V extends HealthMetric
  ? V
  : V extends readonly HealthMetric[]
    ? V[number]
    : never;
type Unsupported = {
  readonly status: "unsupported";
  readonly source: HealthOperationContext["source"];
  readonly operation: string;
};
/** One bounded page. record selects only declared native types;first type is the default.
 * Exact units,record kinds,changes/cursors and native values survive;no physiological conversion. */
export type HealthStoreReader<V> = (
  query: Omit<HistoryOptions, "metric"> &
    (V extends HealthMetric
      ? { readonly record?: never }
      : { readonly record?: RouteMetric<V> }),
  context: HealthOperationContext,
) => Promise<HealthPayload<HealthHistoryPage<RouteMetric<V>>> | Unsupported>;
type Readers<R extends HealthStoreRoutes> = {
  readonly [
    K in keyof R as K extends CommonMetric ? (typeof healthGetters)[K] : never
  ]: HealthStoreReader<R[K]>;
};
export type HealthStoreDefinition<
  C extends HealthStoreClient,
  M extends HealthMetric,
  R extends HealthStoreRoutes,
  P,
> = Readers<R> & {
  readonly id: string;
  readonly transport: "native";
  readonly api: C;
  readonly setup: (
    input: {
      readonly metrics?: readonly M[];
      readonly requestPermissions?: boolean;
    },
    context: HealthOperationContext,
  ) => ReturnType<ReturnType<typeof nativeHealthDevice<C>>["setup"]>;
  readonly disconnect: () => void;
  /** Static route contract,not a permission grant or physical-device identity. Reads no records. */
  readonly getProfile: () => HealthPayload<P>;
};
/** Internal shared source-profile coordinator. Retains canonical pages/client by reference. */
export function healthStoreDevice<
  C extends HealthStoreClient,
  const M extends HealthMetric,
  const R extends HealthStoreRoutes,
  P,
>(
  client: C,
  options: {
    id: string;
    metrics: readonly M[];
    defaults: readonly M[];
    routes: R;
    profile: P;
  },
): HealthStoreDefinition<C, M, R, P> {
  if (!client.originAppIds.length)
    throw new TypeError("A source profile requires selected publisher IDs");
  const { setup, disconnect } = nativeHealthDevice(client),
    metrics = Object.freeze([...new Set(options.metrics)]),
    defaults = Object.freeze([...options.defaults]);
  if (
    !metrics.length ||
    !defaults.length ||
    defaults.some((m) => !metrics.includes(m))
  )
    throw new TypeError("Invalid profile metric scope");
  for (const metric of metrics) checkMetric(metric, client.provider);
  const getters: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(options.routes)) {
    if (key === "profile" || !Object.hasOwn(healthGetters, key))
      throw new TypeError("Invalid native-store route");
    const records = Object.freeze(
      typeof value === "string" ? [value] : [...value!],
    );
    if (!records.length || records.some((m) => !metrics.includes(m as M)))
      throw new TypeError("Route outside profile scope");
    getters[healthGetters[key as CommonMetric]] = (
      query: Omit<HistoryOptions, "metric"> & { record?: HealthMetric },
      context: HealthOperationContext,
    ) => {
      const { record = records[0], ...q } = query;
      if (!records.includes(record))
        throw new TypeError("Invalid native-store record selection");
      return readNativeHealthPage(client, record, q, context);
    };
  }
  return Object.freeze({
    id: options.id,
    transport: "native",
    api: client,
    ...getters,
    async setup(
      input: { metrics?: readonly M[]; requestPermissions?: boolean },
      context: HealthOperationContext,
    ) {
      const o = healthStoreFields(input, ["metrics", "requestPermissions"]),
        selected = o.metrics ?? defaults;
      if (
        !Array.isArray(selected) ||
        !selected.length ||
        selected.length > metrics.length ||
        selected.some((m) => !metrics.includes(m)) ||
        (o.requestPermissions !== undefined &&
          typeof o.requestPermissions !== "boolean")
      )
        throw new TypeError("Invalid source-profile setup");
      return setup(
        {
          metrics: [...new Set(selected)],
          ...(o.requestPermissions === undefined
            ? {}
            : { requestPermissions: o.requestPermissions }),
        },
        context,
      );
    },
    getProfile: () => healthReading(options.profile),
    disconnect,
  }) as HealthStoreDefinition<C, M, R, P>;
}
export function healthStoreFields(
  input: unknown,
  keys: readonly string[],
): Record<string, unknown> {
  if (
    !input ||
    typeof input !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(input))
  )
    throw new TypeError("Invalid source-profile configuration");
  const out: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key)!;
    if (
      typeof key !== "string" ||
      !keys.includes(key) ||
      !d.enumerable ||
      !("value" in d) ||
      d.value === undefined
    )
      throw new TypeError("Invalid source-profile field");
    out[key] = d.value;
  }
  return out;
}
export function healthStoreOptions(
  input: unknown,
  extra: readonly string[] = [],
) {
  const o = healthStoreFields(input, [
    "provider",
    "originAppIds",
    "targetUserId",
    "connectionId",
    "deviceId",
    "bridge",
    "maxConcurrent",
    "timeoutMs",
    "permissionTimeoutMs",
    "maxRecordsPerResponse",
    "maxPointsPerResponse",
    ...extra,
  ]);
  if (
    !["health-connect", "healthkit"].includes(o.provider as string) ||
    !Array.isArray(o.originAppIds) ||
    !o.originAppIds.length
  )
    throw new TypeError(
      "Explicit provider and observed publisher IDs are required",
    );
  return o as unknown as HealthStoreProfileOptions & Record<string, unknown>;
}
