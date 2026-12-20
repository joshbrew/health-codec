import { healthGetters, healthReady, healthReading } from "../../api/index.js";
import type {
  HealthMetric,
  HealthOperationContext,
  HealthPayload,
} from "../../api/types.js";
import { sdcStateTypes, type SdcTypeMap, type SdcStateType } from "./model.js";
import {
  SdcError,
  type SdcConnection,
  type SdcDecoded,
  type SdcReadRequest,
  type SdcTakeRequest,
  type SdcReport,
} from "./types.js";
export interface SdcMetricSelection<T extends SdcStateType = SdcStateType> {
  /** Exact descriptor handles. No nomenclature/unit/patient identity inference. */ readonly handles: readonly string[];
  /** Expected concrete native state type. Unexpected types fail,never cast silently. */ readonly type: T;
}
export type SdcMetrics = Partial<
  Readonly<
    Record<Exclude<HealthMetric, "devices" | "events">, SdcMetricSelection>
  >
>;
type State<M, K extends keyof M> =
  M[K] extends SdcMetricSelection<infer T> ? SdcTypeMap[T] : never;
export function sdcSelectStates<T extends SdcStateType>(
  decoded: SdcDecoded<"GetMdStateResponse">,
  selection: SdcMetricSelection<T>,
): readonly SdcTypeMap[T][] {
  const states = decoded.message.elements.MdState?.elements.State ?? [];
  if (
    states.some(
      (s) =>
        s.type !== selection.type ||
        !selection.handles.includes(s.attributes.DescriptorHandle),
    )
  )
    throw new SdcError("schema");
  return states as readonly SdcTypeMap[T][];
}
export type SdcDefinition<
  Input,
  M extends SdcMetrics,
  C extends SdcConnection = SdcConnection,
> = {
  readonly id: "sdc";
  readonly transport: "native";
  readonly api: { readonly connection: () => C | undefined };
  setup(
    input: Input,
    context: HealthOperationContext,
  ): Promise<{ status: "ready"; session: C }>;
  disconnect(context: HealthOperationContext<C>): Promise<void>;
  getDevices(
    request: SdcReadRequest | undefined,
    context: HealthOperationContext<C>,
  ): Promise<
    HealthPayload<SdcDecoded<"GetMdibResponse">, SdcDecoded<"GetMdibResponse">>
  >;
  getEvents(
    request: SdcTakeRequest | undefined,
    context: HealthOperationContext<C>,
  ): Promise<HealthPayload<readonly SdcReport[], readonly SdcReport[]>>;
  readonly streams: {
    readonly events: (
      request: SdcTakeRequest | undefined,
      context: HealthOperationContext<C>,
    ) => AsyncIterable<
      HealthPayload<readonly SdcReport[], readonly SdcReport[]>
    >;
  };
} & {
  readonly [K in keyof M & HealthMetric as (typeof healthGetters)[K]]: (
    request: SdcReadRequest | undefined,
    context: HealthOperationContext<C>,
  ) => Promise<
    HealthPayload<readonly State<M, K>[], SdcDecoded<"GetMdStateResponse">>
  >;
};
/** Familiar getters use native GetMdState for explicitly mapped handles;events carries waveform/descriptor/context reports. No hidden polling or resampling. */
export function sdcDevice<
  Input,
  const M extends SdcMetrics = {},
  C extends SdcConnection = SdcConnection,
>(options: {
  readonly metrics?: M;
  readonly connect: (input: Input, signal: AbortSignal) => Promise<C>;
}): SdcDefinition<Input, M, C> {
  if (
    !options ||
    typeof options.connect !== "function" ||
    (options.metrics !== undefined &&
      (!options.metrics ||
        typeof options.metrics !== "object" ||
        Array.isArray(options.metrics)))
  )
    throw new SdcError("input");
  const metrics: Record<string, SdcMetricSelection> = Object.create(null);
  for (const [key, value] of Object.entries(options.metrics ?? {})) {
    if (
      !Object.hasOwn(healthGetters, key) ||
      ["devices", "events"].includes(key) ||
      !value ||
      typeof value.type !== "string" ||
      !sdcStateTypes.includes(value.type) ||
      !Array.isArray(value.handles) ||
      !value.handles.length ||
      value.handles.length > 256 ||
      new Set(value.handles).size !== value.handles.length ||
      value.handles.some(
        (h: unknown) =>
          typeof h !== "string" ||
          !h.length ||
          h.length > 1024 ||
          /[\x00-\x1f\x7f]/.test(h),
      )
    )
      throw new SdcError("input");
    metrics[key] = Object.freeze({
      type: value.type,
      handles: Object.freeze([...value.handles]),
    });
  }
  let active: C | undefined,
    connecting = false;
  const invoke = async <T>(
    context: HealthOperationContext<C>,
    fn: (c: C) => Promise<T>,
  ) => {
    if (context.signal.aborted) throw new SdcError("aborted");
    const c = context.session;
    if (!c || c !== active || c.closed) throw new SdcError("closed");
    const abort = () => void c.close().catch(() => {});
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      const result = await fn(c);
      if (context.signal.aborted) throw new SdcError("aborted");
      return result;
    } finally {
      context.signal.removeEventListener("abort", abort);
    }
  };
  const events = (
    r: SdcTakeRequest | undefined,
    ctx: HealthOperationContext<C>,
  ) => invoke(ctx, async (c) => healthReading(await c.take(r)));
  const getters: Record<string, unknown> = Object.create(null);
  for (const [key, selection] of Object.entries(metrics))
    getters[healthGetters[key as HealthMetric]] = (
      r: SdcReadRequest | undefined,
      ctx: HealthOperationContext<C>,
    ) =>
      invoke(ctx, async (c) => {
        const raw = await c.getMdState(selection.handles, r);
        return healthReading(sdcSelectStates(raw, selection), raw);
      });
  return Object.freeze({
    ...getters,
    id: "sdc",
    transport: "native",
    api: Object.freeze({ connection: () => active }),
    async setup(input: Input, context: HealthOperationContext) {
      if (connecting || (active && !active.closed)) throw new SdcError("busy");
      connecting = true;
      try {
        if (context.signal.aborted) throw new SdcError("aborted");
        const c = await options.connect(input, context.signal);
        if (context.signal.aborted) {
          await c.close();
          throw new SdcError("aborted");
        }
        active = c;
        return healthReady(c);
      } finally {
        connecting = false;
      }
    },
    async disconnect(context: HealthOperationContext<C>) {
      await context.session?.close();
    },
    getDevices: (
      r: SdcReadRequest | undefined,
      ctx: HealthOperationContext<C>,
    ) => invoke(ctx, async (c) => healthReading(await c.snapshot(r))),
    getEvents: events,
    streams: Object.freeze({
      async *events(
        r: SdcTakeRequest | undefined,
        ctx: HealthOperationContext<C>,
      ) {
        if (!r?.waitMs) throw new SdcError("input");
        while (true) {
          const result = await events(r, ctx);
          if (result.data.length) yield result;
        }
      },
    }),
  }) as SdcDefinition<Input, M, C>;
}
