import { healthReading, healthReady } from "../../api/index.js";
import type { HealthOperationContext } from "../../api/types.js";
import { IsmrmrdHdf5Error } from "./hdf5-types.js";
import type {
  IsmrmrdHdf5Recording,
  IsmrmrdHdf5Read,
  IsmrmrdHdf5Stream,
} from "./hdf5-types.js";
export interface IsmrmrdHdf5DeviceOptions<
  Input,
  Connection extends IsmrmrdHdf5Recording = IsmrmrdHdf5Recording,
> {
  readonly open: (input: Input, signal: AbortSignal) => Promise<Connection>;
}
/** Common finite-file imaging workflow. Choose a native dataset family;no cross-dataset time/order association is guessed. */
export function ismrmrdHdf5Device<
  Input,
  Connection extends IsmrmrdHdf5Recording = IsmrmrdHdf5Recording,
>(options: IsmrmrdHdf5DeviceOptions<Input, Connection>) {
  let active: Connection | undefined;
  if (typeof options?.open !== "function") throw new IsmrmrdHdf5Error("input");
  const connection = (ctx: HealthOperationContext<Connection>) => {
    if (ctx.signal.aborted) throw new IsmrmrdHdf5Error("aborted");
    if (!ctx.session || ctx.session !== active || ctx.session.closed)
      throw new IsmrmrdHdf5Error("closed");
    return ctx.session;
  };
  const watch = (c: Connection, ctx: HealthOperationContext<Connection>) => {
    const abort = () => void c.close().catch(() => {});
    ctx.signal.addEventListener("abort", abort, { once: true });
    if (ctx.signal.aborted) abort();
    return () => ctx.signal.removeEventListener("abort", abort);
  };
  function read(c: Connection, r: IsmrmrdHdf5Read) {
    if (r?.kind === "acquisition") return c.readAcquisition(r.index);
    if (r?.kind === "waveform") return c.readWaveform(r.index);
    if (r?.kind === "image") return c.readImage(r.path, r.index);
    if (r?.kind === "array") return c.readArray(r.path, r.index);
    if (r?.kind === "text") return c.readText(r.path);
    throw new IsmrmrdHdf5Error("input");
  }
  return Object.freeze({
    id: "ismrmrd-hdf5",
    transport: "file" as const,
    api: Object.freeze({ connection: () => active }),
    async setup(input: Input, ctx: HealthOperationContext) {
      if (active && !active.closed) throw new IsmrmrdHdf5Error("busy");
      const c = await options.open(input, ctx.signal);
      if (ctx.signal.aborted) {
        await c.close();
        throw new IsmrmrdHdf5Error("aborted");
      }
      active = c;
      return healthReady(c);
    },
    async disconnect(ctx: HealthOperationContext<Connection>) {
      await ctx.session?.close();
    },
    async getImaging(
      request: IsmrmrdHdf5Read,
      ctx: HealthOperationContext<Connection>,
    ) {
      const c = connection(ctx),
        unwatch = watch(c, ctx);
      try {
        const record = await read(c, request);
        connection(ctx);
        return healthReading(record, record.raw);
      } finally {
        unwatch();
      }
    },
    streams: Object.freeze({
      async *imaging(
        request: IsmrmrdHdf5Stream,
        ctx: HealthOperationContext<Connection>,
      ) {
        const c = connection(ctx),
          manifest = c.manifest;
        const dataset =
          request?.kind === "acquisition"
            ? manifest.acquisitions
            : request?.kind === "waveform"
              ? manifest.waveforms
              : request?.kind === "image"
                ? manifest.images.find((s) => s.path === request.path)
                : request?.kind === "array"
                  ? manifest.arrays.find((s) => s.path === request.path)
                  : undefined;
        if (!dataset) throw new IsmrmrdHdf5Error("input");
        let start = request.start ?? 0,
          count = request.count ?? dataset.count - start;
        if (
          !Number.isSafeInteger(start) ||
          !Number.isSafeInteger(count) ||
          start < 0 ||
          count < 0 ||
          start > dataset.count - count
        )
          throw new IsmrmrdHdf5Error("bounds");
        const unwatch = watch(c, ctx);
        try {
          while (count > 0) {
            connection(ctx);
            const record = await read(c, { ...request, index: start });
            connection(ctx);
            yield healthReading(record, record.raw);
            start++;
            count--;
          }
        } finally {
          unwatch();
        }
      },
    }),
  });
}
