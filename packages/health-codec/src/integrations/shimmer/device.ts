import { callbackDevice } from "../../api/callback.js";
import type {
  CallbackDeviceDefinition,
  LocalRoute,
} from "../../api/callback.js";
import { connectShimmer } from "./client.js";
import { ShimmerError, text } from "./snapshot.js";
import type {
  ShimmerMapping,
  ShimmerSdk,
  ShimmerOptions,
  ShimmerBatch,
  ShimmerMetricBatch,
  ShimmerConnection,
} from "./types.js";
const metrics = new Set([
  "eeg",
  "eog",
  "emg",
  "ecg",
  "ppg",
  "eda",
  "temperature",
  "accelerometer",
  "gyroscope",
  "magnetometer",
  "pressure",
  "events",
]);
const key = (name: string, kind: string | null) => JSON.stringify([name, kind]);
/** Captures the mapping once; native field order is indexed once per SDK layout, not per metric/sample. */
export function createShimmerProjection<const M extends ShimmerMapping>(
  mapping: M,
): (batch: ShimmerBatch) => { readonly [K in keyof M]: ShimmerMetricBatch } {
  const entries = Object.entries(mapping).map(([metric, fields]) => {
    if (
      !metrics.has(metric) ||
      !Array.isArray(fields) ||
      !fields.length ||
      fields.length > 256 ||
      fields.some(
        (f) => !f || !text(f.name) || ![null, "raw", "cal"].includes(f.kind),
      )
    )
      throw new TypeError("Invalid Shimmer field mapping");
    const ids = fields.map((f) => key(f.name, f.kind));
    if (new Set(ids).size !== ids.length)
      throw new TypeError("Duplicate Shimmer field mapping");
    return [metric, ids] as const;
  });
  if (!entries.length)
    throw new TypeError("At least one Shimmer metric is required");
  let layout:
      | readonly {
          readonly name: string;
          readonly kind: string | null;
          readonly unit: string | null;
        }[]
      | undefined,
    indices: readonly (readonly [string, readonly number[]])[];
  return (batch) => {
    const first = batch.frames[0]?.fields;
    if (!first) throw new ShimmerError("invalid-output");
    if (
      !layout ||
      first.length !== layout.length ||
      first.some(
        (f, i) =>
          f.name !== layout![i].name ||
          f.kind !== layout![i].kind ||
          f.unit !== layout![i].unit,
      )
    ) {
      const index = new Map(first.map((f, i) => [key(f.name, f.kind), i]));
      const compiled = entries.map(
        ([metric, ids]) =>
          [
            metric,
            ids.map((id) => {
              const n = index.get(id);
              if (n === undefined) throw new ShimmerError("invalid-output");
              return n;
            }),
          ] as const,
      );
      layout = first.map((f) => ({ name: f.name, kind: f.kind, unit: f.unit }));
      indices = compiled;
    }
    for (const frame of batch.frames) {
      if (
        frame.fields.length !== layout!.length ||
        frame.fields.some(
          (f, i) =>
            f.name !== layout![i].name ||
            f.kind !== layout![i].kind ||
            f.unit !== layout![i].unit,
        )
      )
        throw new ShimmerError("identity-changed");
    }
    return Object.freeze(
      Object.fromEntries(
        indices.map(([metric, selected]) => [
          metric,
          Object.freeze({
            descriptor: batch.descriptor,
            frames: Object.freeze(
              batch.frames.map((frame) =>
                Object.freeze(selected.map((i) => frame.fields[i])),
              ),
            ),
          }),
        ]),
      ),
    ) as { readonly [K in keyof M]: ShimmerMetricBatch };
  };
}
type Routes<M extends ShimmerMapping, C extends ShimmerSdk> = {
  readonly [K in keyof M]: LocalRoute<ShimmerConnection<C>, ShimmerBatch> & {
    readonly select: (batch: ShimmerBatch) => ShimmerMetricBatch;
  };
};
/** Minimal common workflow for a host-supplied Shimmer SDK/transport. Metric fields are explicit, model-specific native methods remain on .api.connection().sdk.
 * One reader owns the physical stream. To consume simultaneous ECG/PPG/motion, project multiple groups from the same .raw batch with createShimmerProjection().
 * A single getter returns one fixed-size batch then STOPs; a stream holds acquisition until iteration ends.
 */
export function shimmerDevice<
  C extends ShimmerSdk,
  const M extends ShimmerMapping,
>(
  options: ShimmerOptions<C> & {
    readonly maxBufferedReadings?: number;
    readonly maxBufferedBytes?: number;
  },
  mapping: M,
): CallbackDeviceDefinition<
  void,
  ShimmerConnection<C>,
  ShimmerBatch,
  Routes<M, C>
> {
  options = { ...options };
  const project = createShimmerProjection(mapping);
  const projections = new WeakMap<ShimmerBatch, ReturnType<typeof project>>();
  const routes = Object.fromEntries(
    Object.keys(mapping).map((metric) => [
      metric,
      {
        select(batch: ShimmerBatch) {
          let selected = projections.get(batch);
          if (!selected) {
            selected = project(batch);
            projections.set(batch, selected);
          }
          return selected[metric as keyof M];
        },
        start: (c: ShimmerConnection<C>) => c.start(),
        stop: (c: ShimmerConnection<C>) => c.stop(),
      },
    ]),
  ) as Routes<M, C>;
  return callbackDevice({
    id: options.model,
    transport: options.transport,
    bufferWhileIdle: false,
    maxBufferedReadings: options.maxBufferedReadings,
    maxBufferedBytes: options.maxBufferedBytes,
    retainedBytes: (batch) => batch.retainedBytes,
    connect: (_input: void, callbacks, signal) =>
      connectShimmer({
        ...options,
        signal,
        onBatch: callbacks.push,
        onError: callbacks.fail,
      }),
    routes,
  });
}
