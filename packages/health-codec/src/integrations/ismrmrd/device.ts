import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext } from "../../api/types.js";
import { IsmrmrdError } from "./types.js";
import type { IsmrmrdRecording } from "./types.js";
export interface IsmrmrdDeviceOptions<
  Input,
  Connection extends IsmrmrdRecording = IsmrmrdRecording,
> {
  readonly open: (input: Input, signal: AbortSignal) => Promise<Connection>;
  readonly transport?: "file" | "tcp" | "native";
}
/** Mixed acquisition/image/waveform/config stream: each message is delivered once,without filtering or loss.
 * getImaging reads the next native record; stream('imaging') drains finite/session input under backpressure. */
export function ismrmrdDevice<
  Input,
  Connection extends IsmrmrdRecording = IsmrmrdRecording,
>(options: IsmrmrdDeviceOptions<Input, Connection>) {
  if (
    typeof options?.open !== "function" ||
    (options.transport !== undefined &&
      !["file", "tcp", "native"].includes(options.transport))
  )
    throw new IsmrmrdError("input");
  let active: Connection | undefined;
  const connection = (context: HealthOperationContext<Connection>) => {
    if (context.signal.aborted) throw new IsmrmrdError("aborted");
    if (!context.session || context.session !== active)
      throw new IsmrmrdError("closed");
    return context.session;
  };
  const watch = (
    c: Connection,
    context: HealthOperationContext<Connection>,
  ) => {
    const abort = () => void c.close().catch(() => {});
    context.signal.addEventListener("abort", abort, { once: true });
    if (context.signal.aborted) abort();
    return () => context.signal.removeEventListener("abort", abort);
  };
  return Object.freeze({
    id: "ismrmrd",
    transport: options.transport ?? "file",
    api: Object.freeze({ connection: () => active }),
    async setup(input: Input, context: HealthOperationContext) {
      if (active && !active.closed) throw new IsmrmrdError("busy");
      const c = await options.open(input, context.signal);
      if (context.signal.aborted) {
        await c.close();
        throw new IsmrmrdError("aborted");
      }
      active = c;
      return healthReady(c);
    },
    async disconnect(context: HealthOperationContext<Connection>) {
      await context.session?.close();
    },
    async getImaging(
      _request: undefined,
      context: HealthOperationContext<Connection>,
    ) {
      const c = connection(context),
        unwatch = watch(c, context);
      try {
        const result = await c.messages.next();
        if (result.done) throw new IsmrmrdError("closed");
        return healthReading(result.value);
      } finally {
        unwatch();
      }
    },
    streams: Object.freeze({
      async *imaging(
        _request: undefined,
        context: HealthOperationContext<Connection>,
      ) {
        const c = connection(context),
          unwatch = watch(c, context);
        try {
          while (true) {
            connection(context);
            const result = await c.messages.next();
            if (result.done) return;
            yield healthReading(result.value);
          }
        } finally {
          unwatch();
        }
      },
    }),
  });
}
