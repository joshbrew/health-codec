import { createViatomEcg } from "./client.js";
import { viatomEcgLiveDevice, type ViatomEcgMapping } from "./device-core.js";
import type {
  ViatomEcgFamily,
  ViatomEcgOptions,
  ViatomEcgConnection,
  ViatomEcgMetadata,
} from "./types.js";
export type {
  ViatomEcgMapping,
  ViatomEcgData,
  ViatomEcgRoutes,
} from "./device-core.js";
/** Selected common getters and native .api.connection();one owned demand cursor,with raw frames and host receipt clocks. */
export function viatomEcgDevice<
  const M extends ViatomEcgMapping<F>,
  const F extends ViatomEcgFamily,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomEcgMapping<F>>, never>,
  input: Omit<ViatomEcgOptions<F>, "signal"> & { readonly family: F },
) {
  return viatomEcgLiveDevice<
    M,
    F,
    ViatomEcgConnection<F>,
    ViatomEcgMetadata<F>
  >(mapping, input, (prepared, signal) =>
    createViatomEcg<F>({ ...prepared, signal } as ViatomEcgOptions<F> & {
      family: F;
    }),
  );
}
