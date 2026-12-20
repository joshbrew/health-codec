import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext } from "../../api/types.js";
import { UltrasoundError } from "./types.js";
import type { UltrasoundConnection } from "./types.js";
/** One RF/IQ output per handle. getImaging reads a whole next frame; select channels from that same frame rather than draining the cursor once per metric. */
export function arrusDevice<
  Input,
  C extends UltrasoundConnection = UltrasoundConnection,
>(options: {
  readonly connect: (input: Input, signal: AbortSignal) => Promise<C>;
}) {
  if (typeof options?.connect !== "function")
    throw new UltrasoundError("input");
  let active: C | undefined,
    connecting = false;
  const read = async (
    signal: AbortSignal | undefined,
    context: HealthOperationContext<C>,
  ) => {
    if (context.signal.aborted) throw new UltrasoundError("aborted");
    const c = context.session;
    if (!c || c !== active || c.closed) throw new UltrasoundError("closed");
    const abort = () => void c.close().catch(() => {});
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      const frame = await c.read(signal);
      if (context.signal.aborted) throw new UltrasoundError("aborted");
      return healthReading(frame);
    } finally {
      context.signal.removeEventListener("abort", abort);
    }
  };
  return Object.freeze({
    id: "arrus" as const,
    transport: "native" as const,
    api: Object.freeze({ connection: () => active }),
    async setup(input: Input, context: HealthOperationContext) {
      if (connecting || (active && !active.closed))
        throw new UltrasoundError("busy");
      connecting = true;
      try {
        if (context.signal.aborted) throw new UltrasoundError("aborted");
        const c = await options.connect(input, context.signal);
        if (context.signal.aborted) {
          await c.close();
          throw new UltrasoundError("aborted");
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
    getImaging(
      request: { readonly signal?: AbortSignal } | undefined,
      context: HealthOperationContext<C>,
    ) {
      return read(request?.signal, context);
    },
    streams: Object.freeze({
      async *imaging(
        request: { readonly signal?: AbortSignal } | undefined,
        context: HealthOperationContext<C>,
      ) {
        while (true) {
          const r = await read(request?.signal, context);
          if (r.data === null) return;
          yield healthReading(r.data);
        }
      },
    }),
  });
}
