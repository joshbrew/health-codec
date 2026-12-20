import { healthReady, healthReading, healthGetters } from "../../api/index.js";
import type {
  HealthOperationContext,
  HealthMetric,
  HealthPayload,
} from "../../api/types.js";
import { OpenIceError } from "./types.js";
import type {
  OpenIceConnection,
  OpenIceMetricReaders,
  OpenIceReadRequest,
  OpenIceBatch,
} from "./types.js";
import { openIceReaders } from "./config.js";
type Topic<R, K extends keyof R> = R[K] extends { readonly topic: infer T }
  ? T extends import("./model.js").OpenIceTopic
    ? T
    : never
  : never;
type Payload<R, K extends keyof R> = HealthPayload<
  OpenIceBatch<Topic<R, K>>,
  OpenIceBatch<Topic<R, K>>
>;
export type OpenIceDefinition<
  Input,
  R extends OpenIceMetricReaders,
  C extends OpenIceConnection<R> = OpenIceConnection<R>,
> = {
  readonly id: "openice";
  readonly transport: "native";
  readonly api: { readonly connection: () => C | undefined };
  setup(
    input: Input,
    context: HealthOperationContext,
  ): Promise<{ status: "ready"; session: C }>;
  disconnect(context: HealthOperationContext<C>): Promise<void>;
  readonly streams: {
    readonly [K in keyof R & HealthMetric]: (
      request: OpenIceReadRequest | undefined,
      context: HealthOperationContext<C>,
    ) => AsyncIterable<Payload<R, K>>;
  };
} & {
  readonly [K in keyof R & HealthMetric as (typeof healthGetters)[K]]: (
    request: OpenIceReadRequest | undefined,
    context: HealthOperationContext<C>,
  ) => Promise<Payload<R, K>>;
};
/** Declare the familiar getters you support. Each uses a separate selected reader with its own native topic/output hints. */
export function openIceDevice<
  Input,
  const R extends OpenIceMetricReaders,
  C extends OpenIceConnection<R> = OpenIceConnection<R>,
>(options: {
  readonly readers: R;
  readonly connect: (
    input: Input,
    readers: R,
    signal: AbortSignal,
  ) => Promise<C>;
}): OpenIceDefinition<Input, R, C> {
  const readers = openIceReaders(options.readers);
  if (
    Object.keys(readers).some((k) => !Object.hasOwn(healthGetters, k)) ||
    typeof options.connect !== "function"
  )
    throw new OpenIceError("input");
  let active: C | undefined;
  const current = (context: HealthOperationContext<C>) => {
    if (context.signal.aborted) throw new OpenIceError("aborted");
    if (
      !context.session ||
      context.session !== active ||
      context.session.closed
    )
      throw new OpenIceError("closed");
    return context.session;
  };
  const take = async (
    key: keyof R & string,
    request: OpenIceReadRequest | undefined,
    context: HealthOperationContext<C>,
  ) => {
    const c = current(context),
      abort = () => void c.close().catch(() => {});
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      const batch = await c.take(key, request);
      current(context);
      return healthReading(batch);
    } finally {
      context.signal.removeEventListener("abort", abort);
    }
  };
  const getters: Record<string, unknown> = Object.create(null),
    streams: Record<string, unknown> = Object.create(null);
  for (const key of Object.keys(readers) as (keyof R & HealthMetric)[]) {
    getters[healthGetters[key]] = (
      request: OpenIceReadRequest | undefined,
      context: HealthOperationContext<C>,
    ) => take(key, request, context);
    streams[key] = async function* (
      request: OpenIceReadRequest | undefined,
      context: HealthOperationContext<C>,
    ) {
      if (!request?.waitMs) throw new OpenIceError("input");
      while (true) {
        const result = await take(key, request, context);
        if (result.data.samples.length) yield result;
      }
    };
  }
  return Object.freeze({
    ...getters,
    id: "openice",
    transport: "native",
    api: Object.freeze({ connection: () => active }),
    async setup(input: Input, context: HealthOperationContext) {
      if (active && !active.closed) throw new OpenIceError("busy");
      const c = await options.connect(input, readers, context.signal);
      if (context.signal.aborted) {
        await c.close();
        throw new OpenIceError("aborted");
      }
      active = c;
      return healthReady(c);
    },
    async disconnect(context: HealthOperationContext<C>) {
      await context.session?.close();
    },
    streams: Object.freeze(streams),
  }) as OpenIceDefinition<Input, R, C>;
}
