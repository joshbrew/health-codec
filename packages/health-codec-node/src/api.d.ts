import type { HealthMetric, HealthOperationContext } from 'health-codec/api';
import type { PullDeviceDefinition, PullRoute } from 'health-codec/api/pull';
import type { BridgeBatch, BridgeDescriptor, BrainFlowBatch } from 'health-codec/bridges';
import type { LslOptions, LslInletSession, BrainFlowOptions, BrainFlowSession, NativeRead } from './index.js';
export interface NativePollOptions {
  /** Empty native reads back off from this interval; default10ms. No background polling or prefetch. */
  readonly emptyPollMs?: number;
  /** Maximum empty backoff, default250ms. Does not alter native acquisition rate. */
  readonly maxEmptyPollMs?: number;
}
export interface NativeDeviceOptions extends NativePollOptions {
  /** Keep the complete native batch in raw and expose host-filtered rows in data. */
  readonly preserveRaw?: boolean;
}
export interface BrainFlowMetricRoute {
  /** Explicit selected DEFAULT=0/AUXILIARY=1/ANCILLARY=2. Each has its own clock/rate/rows. */
  readonly preset: 0 | 1 | 2;
  /** Explicit native row:N keys. Omit to retain the complete preset; raw always retains every native row. */
  readonly channels?: readonly `row:${number}`[];
}
type NativeRoutes<C, K extends PropertyKey, B extends BridgeBatch = BridgeBatch> = {
  readonly [M in K]: PullRoute<C, NativeRead<B>> & {
    select: (batch: NativeRead<B>) => B;
    raw: (batch: NativeRead<B>) => B;
  };
};
export interface NativeCommandRequest {
  readonly signal?: AbortSignal;
}
export type LslDeviceCommands = {
  /** Exact native stream descriptors, including selected metadata. No additional samples are pulled. */
  readonly describe: (
    request: NativeCommandRequest | undefined,
    context: HealthOperationContext<LslInletSession>,
  ) => LslInletSession['ready'];
  /** Native source-to-local clock evidence in seconds. Original timestamps are never modified. */
  readonly clockCorrection: (
    request: NativeCommandRequest | undefined,
    context: HealthOperationContext<LslInletSession>,
  ) => ReturnType<LslInletSession['clockCorrection']>;
};
export type BrainFlowDeviceCommands = {
  /** All selected preset descriptors and native rows; no acquisition/read is added. */
  readonly describe: (
    request: NativeCommandRequest | undefined,
    context: HealthOperationContext<BrainFlowSession>,
  ) => BrainFlowSession['ready'];
  /** Explicit software marker in one selected preset. Not a hardware trigger; native finite/nonzero validation applies. */
  readonly insertMarker: (
    request: { readonly value: number; readonly preset?: 0 | 1 | 2; readonly signal?: AbortSignal },
    context: HealthOperationContext<BrainFlowSession>,
  ) => ReturnType<BrainFlowSession['insertMarker']>;
};
/** Own an isolated native LSL inlet with common getters/streams. No automatic clock correction, float conversion, SDK discovery or recording.
 * Labels declare host-known semantics. Setup accepts the exact LslOptions; selected uid is recommended. Normal reader return leaves acquisition alive.
 */
export declare function lslDevice<const Metrics extends readonly HealthMetric[]>(
  metrics: Metrics,
  options?: NativeDeviceOptions,
): PullDeviceDefinition<
  LslOptions & { readonly signal?: AbortSignal },
  LslInletSession,
  NativeRead,
  NativeRoutes<LslInletSession, Metrics[number]>
> & { readonly commands: LslDeviceCommands };
/** Own an isolated BrainFlow session; map host-known metrics to selected presets/rows. Source clocks/native units remain authoritative.
 * Unfiltered projections share arrays with raw. With host DSP, enable preserveRaw for every original row alongside the filtered projection.
 */
export declare function brainFlowDevice<
  const Mapping extends Partial<Record<HealthMetric, BrainFlowMetricRoute>>,
>(
  mapping: Mapping,
  options?: NativeDeviceOptions,
): PullDeviceDefinition<
  BrainFlowOptions & { readonly signal?: AbortSignal },
  BrainFlowSession,
  NativeRead<BrainFlowBatch>,
  NativeRoutes<BrainFlowSession, keyof Mapping, BrainFlowBatch>
> & { readonly commands: BrainFlowDeviceCommands };
