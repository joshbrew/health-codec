import { type PullRoute, type PullDeviceDefinition } from "../../api/pull.js";
import { type BiopacMapping, type BiopacMetric, type BiopacSnapshotRoutes } from "./device.js";
import type { BiopacBinaryConnection, BiopacBinaryReading, BiopacBinarySegment } from "./binary.js";
export interface BiopacWaveform<M extends BiopacMetric = BiopacMetric> {
    readonly kind: "waveform";
    readonly metric: M;
    readonly source: BiopacBinaryReading["source"];
    readonly streamId: string;
    readonly transport: "tcp" | "udp";
    readonly continuity: BiopacBinaryReading["packet"]["continuity"];
    /** Each segment retains its explicit connection clock/index basis and per-channel rate. No UTC/sample repair. */
    readonly segments: readonly {
        readonly indexBasis: BiopacBinarySegment["layout"]["indexBasis"];
        readonly frameIndices: Float64Array;
        readonly channels: BiopacBinarySegment["channels"];
    }[];
}
export type BiopacStreamRoutes<M extends BiopacMapping, C extends BiopacBinaryConnection> = {
    readonly [K in keyof BiopacSnapshotRoutes<M, false> & BiopacMetric]: PullRoute<C, BiopacBinaryReading> & {
        select(reading: BiopacBinaryReading): BiopacWaveform<K> | undefined;
    };
};
/** One shared exclusive consumer across all selected metrics/connections. Each read returns the selected values in that packet;
 * multiple connections retain independent clocks and are never merged/aligned. Unrelated packets are counted/discarded by pullDevice.
 * Receiver keeps draining in its own bounded worker while getters are idle. Closing never controls AcqKnowledge acquisition/outputs. */
export declare function biopacStreamDevice<const M extends BiopacMapping, Input, C extends BiopacBinaryConnection>(mapping: M, options: {
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
}): PullDeviceDefinition<Input, C, BiopacBinaryReading, BiopacStreamRoutes<M, C>>;
