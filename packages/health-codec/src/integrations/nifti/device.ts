import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext } from "../../api/types.js";
import { NiftiError, niftiLimit } from "./reader.js";
import type { NiftiRecording, NiftiRead } from "./reader.js";
export interface NiftiDeviceOptions<
  Input,
  Connection extends NiftiRecording = NiftiRecording,
> {
  /** Fresh owned file; host chooses browser Blob/range source or optional Node worker. */
  readonly open: (input: Input, signal: AbortSignal) => Promise<Connection>;
  /** Default 16384 voxels; reduced automatically to fit the recording's byte ceiling. */ readonly batchVoxels?: number;
}
export interface NiftiStreamRead {
  readonly start?: bigint;
  /** Default remaining voxels to EOF. */ readonly count?: bigint;
}
/** Common setup/getImaging/stream('imaging') with a concrete native recording on .api.connection().
 * Each getter explicitly selects a range; streaming is finite and advances only with consumer demand. */
export function niftiDevice<
  Input,
  Connection extends NiftiRecording = NiftiRecording,
>(options: NiftiDeviceOptions<Input, Connection>) {
  const batch = niftiLimit(options.batchVoxels, 16384, 1048576);
  if (typeof options.open !== "function") throw new NiftiError("input");
  let active: Connection | undefined;
  const connection = (context: HealthOperationContext<Connection>) => {
    const c = context.session;
    if (!c || c !== active || c.closed) throw new NiftiError("closed");
    if (context.signal.aborted) throw new NiftiError("aborted");
    return c;
  };
  const watch = (
    context: HealthOperationContext<Connection>,
    c: Connection,
  ) => {
    const abort = () => {
      void c.close().catch(() => {});
    };
    context.signal.addEventListener("abort", abort, { once: true });
    if (context.signal.aborted) abort();
    return () => context.signal.removeEventListener("abort", abort);
  };
  return Object.freeze({
    id: "nifti-file",
    transport: "file" as const,
    api: Object.freeze({ connection: () => active }),
    async setup(input: Input, context: HealthOperationContext) {
      if (active && !active.closed) throw new NiftiError("busy");
      const c = await options.open(input, context.signal);
      if (context.signal.aborted) {
        await c.close();
        throw new NiftiError("aborted");
      }
      active = c;
      return healthReady(c);
    },
    async disconnect(context: HealthOperationContext<Connection>) {
      await context.session?.close();
    },
    async getImaging(
      request: NiftiRead,
      context: HealthOperationContext<Connection>,
    ) {
      const c = connection(context),
        unwatch = watch(context, c);
      try {
        const block = await c.readVoxels(request);
        connection(context);
        return healthReading(block);
      } finally {
        unwatch();
      }
    },
    streams: Object.freeze({
      async *imaging(
        request: NiftiStreamRead | undefined,
        context: HealthOperationContext<Connection>,
      ) {
        const c = connection(context),
          h = c.manifest.header;
        let start = request?.start ?? 0n;
        if (typeof start !== "bigint" || start < 0n)
          throw new NiftiError("bounds");
        let left = request?.count ?? h.voxelCount - start;
        if (
          typeof start !== "bigint" ||
          typeof left !== "bigint" ||
          start < 0n ||
          left < 0n ||
          start + left > h.voxelCount
        )
          throw new NiftiError("bounds");
        const size = Math.min(
          batch,
          Math.floor(c.manifest.maxReadBytes / (h.bitpix / 8)),
        );
        if (size < 1) throw new NiftiError("bounds");
        const unwatch = watch(context, c);
        try {
          while (left > 0n) {
            connection(context);
            const count = Number(left < BigInt(size) ? left : BigInt(size)),
              block = await c.readVoxels({ start, count });
            connection(context);
            yield healthReading(block);
            start += BigInt(count);
            left -= BigInt(count);
          }
        } finally {
          unwatch();
        }
      },
    }),
  });
}
