import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext, HealthPayload } from "../../api/types.js";
import type { PcdReport, PcdConnection } from "./types.js";
import { PcdError } from "./types.js";
export interface PcdReadRequest {
  readonly signal?: AbortSignal;
}
export interface PcdDefinition<Input, C extends PcdConnection = PcdConnection> {
  readonly id: "ihe-pcd";
  readonly transport: "native";
  readonly api: { readonly connection: () => C | undefined };
  setup(
    input: Input,
    context: HealthOperationContext,
  ): Promise<{ status: "ready"; session: C }>;
  disconnect(context: HealthOperationContext<C>): Promise<void>;
  /** One complete observation report,including every channel. EOF yields null. Select many metrics from this same report rather than consuming a frame for each getter. */
  getEvents(
    request: PcdReadRequest | undefined,
    context: HealthOperationContext<C>,
  ): Promise<HealthPayload<PcdReport | null, PcdReport | null>>;
  readonly streams: {
    readonly events: (
      request: PcdReadRequest | undefined,
      context: HealthOperationContext<C>,
    ) => AsyncIterable<HealthPayload<PcdReport, PcdReport>>;
  };
}
/** A clinical push feed has one ordered cursor. The common events handle reads a report once;selectPcdMetrics maps all desired metrics without hidden prefetch/fanout caches. */
export function pcdDevice<
  Input,
  C extends PcdConnection = PcdConnection,
>(options: {
  readonly connect: (input: Input, signal: AbortSignal) => Promise<C>;
}): PcdDefinition<Input, C> {
  if (!options || typeof options.connect !== "function")
    throw new PcdError("input");
  let active: C | undefined,
    connecting = false;
  const read = async (
    r: PcdReadRequest | undefined,
    ctx: HealthOperationContext<C>,
  ) => {
    if (ctx.signal.aborted) throw new PcdError("aborted");
    if (!ctx.session || ctx.session !== active || ctx.session.closed)
      throw new PcdError("closed");
    const c = ctx.session,
      abort = () => void c.close().catch(() => {});
    ctx.signal.addEventListener("abort", abort, { once: true });
    try {
      const report = await c.read(r?.signal);
      if (ctx.signal.aborted) throw new PcdError("aborted");
      return healthReading(report);
    } finally {
      ctx.signal.removeEventListener("abort", abort);
    }
  };
  return Object.freeze({
    id: "ihe-pcd",
    transport: "native",
    api: Object.freeze({ connection: () => active }),
    async setup(input: Input, ctx: HealthOperationContext) {
      if (connecting || (active && !active.closed)) throw new PcdError("busy");
      connecting = true;
      try {
        if (ctx.signal.aborted) throw new PcdError("aborted");
        const c = await options.connect(input, ctx.signal);
        if (ctx.signal.aborted) {
          await c.close();
          throw new PcdError("aborted");
        }
        active = c;
        return healthReady(c);
      } finally {
        connecting = false;
      }
    },
    async disconnect(ctx: HealthOperationContext<C>) {
      await ctx.session?.close();
    },
    getEvents: read,
    streams: Object.freeze({
      async *events(
        r: PcdReadRequest | undefined,
        ctx: HealthOperationContext<C>,
      ) {
        while (true) {
          const result = await read(r, ctx);
          if (result.data === null) return;
          yield healthReading(result.data);
        }
      },
    }),
  });
}
