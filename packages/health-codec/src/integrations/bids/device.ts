import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext } from "../../api/types.js";
import { BidsError } from "./types.js";
import type {
  BidsFile,
  BidsOptions,
  BidsDataset,
  BidsImagingRequest,
} from "./types.js";
import { openBidsDataset } from "./dataset.js";
/** Common metadata workflow; native .api.connection() provides file sources for explicit NIfTI/EEG/NIRS readers.
 * Imaging results contain metadata/provenance, not implicitly loaded pixels. */
export function bidsDevice(options: Omit<BidsOptions, "signal"> = {}) {
  let active: BidsDataset | undefined;
  const connection = (c: HealthOperationContext<BidsDataset>) => {
    if (c.signal.aborted) throw new BidsError("aborted");
    if (!c.session || c.session !== active || c.session.closed)
      throw new BidsError("closed");
    return c.session;
  };
  return Object.freeze({
    id: "bids",
    transport: "file" as const,
    api: Object.freeze({ connection: () => active }),
    async setup(files: readonly BidsFile[], context: HealthOperationContext) {
      if (active && !active.closed) throw new BidsError("busy");
      const c = await openBidsDataset(files, {
        ...options,
        signal: context.signal,
      });
      if (context.signal.aborted) {
        await c.close();
        throw new BidsError("aborted");
      }
      active = c;
      return healthReady(c);
    },
    async disconnect(context: HealthOperationContext<BidsDataset>) {
      await context.session?.close();
    },
    async getImaging(
      request: BidsImagingRequest,
      context: HealthOperationContext<BidsDataset>,
    ) {
      const c = connection(context);
      const data = await c.metadata(request.path, { signal: context.signal });
      connection(context);
      return healthReading(data);
    },
    streams: Object.freeze({
      async *imaging(
        request: readonly BidsImagingRequest[],
        context: HealthOperationContext<BidsDataset>,
      ) {
        for (const item of request) {
          const c = connection(context);
          const data = await c.metadata(item.path, { signal: context.signal });
          connection(context);
          yield healthReading(data);
        }
      },
    }),
  });
}
