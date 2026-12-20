import { type PullDeviceDefinition } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { type NatNetChannels, type NatNetMetric, type NatNetAnyMetric, type NatNetOptions, type NatNetConnection, type NatNetReading, type NatNetFrame, type NatNetDescription } from "./types.js";
export interface NatNetSignalBatch {
    readonly frameNumber: number;
    readonly timestamp: number;
    readonly clockId: string;
    readonly channels: readonly {
        readonly kind: "force-plate" | "device";
        readonly id: number;
        readonly channel: number;
        readonly samples: Float32Array;
        readonly finite: Uint8Array;
        readonly unit: "native-unspecified";
    }[];
}
export type NatNetMetricData<M extends NatNetAnyMetric> = M extends "activity" ? NatNetFrame : M extends "profile" ? readonly NatNetDescription[] : M extends "events" ? HealthEventBatch<NatNetReading> : NatNetSignalBatch;
export type NatNetRoutes<M extends readonly NatNetAnyMetric[]> = {
    readonly [K in M[number]]: {
        read(c: NatNetConnection): Promise<NatNetReading>;
        select(r: NatNetReading): NatNetMetricData<K> | undefined;
    };
};
/** Typed selected motion/events and explicitly bound analog sensors. profile is opt-in and requires model-definition packets in the supplied feed.
 * Native .api.connection().read() exposes model descriptions,server metadata,logs,responses and unknown packets;no SDK or command transaction is implied.
 */
export declare function natNetDevice<const C extends NatNetChannels = {}, const M extends readonly NatNetMetric<C>[] = readonly Exclude<NatNetMetric<C>, "profile">[]>(input: Omit<NatNetOptions, "signal"> & {
    readonly channels?: C;
    readonly metrics?: M;
}): PullDeviceDefinition<Record<string, never>, NatNetConnection, NatNetReading, NatNetRoutes<M>>;
