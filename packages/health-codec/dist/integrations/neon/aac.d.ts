import { type SourceIdentity } from "../../core/index.js";
import type { HealthPayload } from "../../api/types.js";
import { type NeonReading, type NeonStreamDescriptor } from "./models.js";
import { type NeonAacConfiguration } from "./aac-config.js";
export interface NeonAacSequence {
    readonly status: "first" | "next" | "gap" | "duplicate" | "reordered";
    readonly missing: number;
}
export interface NeonAacUnit {
    /** Complete raw AAC frame,without AU-header/ADTS. Not decoded PCM or validated entropy data. */
    readonly bytes: Uint8Array;
    readonly size: number;
    /** Native first AU-index or subsequent AU-index-delta;both are zero in the supported non-interleaved subset. */
    readonly header: Readonly<{
        index: number | undefined;
        indexDelta: number | undefined;
    }>;
    /** Explicit offset from the first contributing packet's native RTP/UTC evidence. */
    readonly offsetTicks: number;
    /** Projected RTP timestamp after offsetTicks,modulo2^32. Not a new measured UTC timestamp. */
    readonly rtpTimestamp: number;
    readonly durationTicks: 960 | 1024;
}
export type NeonAacDiscardReason = "sequence-gap" | "timestamp-changed" | "fragment-interrupted" | "fragment-expired" | "orphan-fragment" | "incomplete-fragment" | "duplicate" | "reordered" | "end-of-input";
interface AudioBase {
    readonly sensor: "audio";
    readonly ssrc: number;
    /** Native first contributing reading's timestamp,also the first AU's RTP time. */
    readonly rtpTimestamp: number;
    readonly timestampUnixNs: bigint | undefined;
    readonly sequence: NeonAacSequence;
}
export type NeonAacOutput = AudioBase & ({
    readonly kind: "access-units";
    readonly packetization: "complete" | "fragmented";
    readonly configuration: NeonAacConfiguration;
    readonly units: readonly NeonAacUnit[];
} | {
    readonly kind: "discard";
    readonly reason: NeonAacDiscardReason;
});
export interface NeonAacRaw {
    readonly source: Readonly<SourceIdentity>;
    readonly descriptor: NeonStreamDescriptor;
    readonly readings: readonly NeonReading<"audio">[];
}
export type NeonAacResult = HealthPayload<NeonAacOutput, NeonAacRaw>;
export interface NeonAacOptions {
    readonly source: SourceIdentity;
    readonly descriptor: NeonStreamDescriptor;
    readonly expectedSsrc?: number;
    /** Default8191,max8191 per AU per RFC3640 AAC-hbr13-bit size. */ readonly maxAccessUnitBytes?: number;
    /** Default128,max4095 complete AUs per RTP packet. */ readonly maxAggregationUnits?: number;
    /** Default1MiB,max8MiB complete retained RTP bytes for a fragmented AU. */ readonly maxRetainedBytes?: number;
    /** Default1024,max65536 fragments per AU. */ readonly maxFragments?: number;
    /** Default2s,max120s whole fragmented-AU age;no background timer. */ readonly maxFragmentAgeMs?: number;
    /** Monotonic host age clock only;never substitutes for source time. */ readonly clock?: () => number;
}
export interface NeonAacStats {
    readonly receivedPackets: number;
    readonly emittedAccessUnits: number;
    readonly discardedFragments: number;
    readonly missingSequenceNumbers: number;
    readonly duplicatePackets: number;
    readonly reorderedPackets: number;
    readonly pendingPackets: number;
    readonly pendingBytes: number;
    readonly pendingAccessUnitBytes: number;
}
export interface NeonAacDepacketizer {
    readonly closed: boolean;
    /** Snapshot one original audio reading. Pending fragments return[];structural/ownership/budget errors are terminal. */
    push(reading: NeonReading<"audio">): readonly NeonAacResult[];
    expire(): readonly NeonAacResult[];
    /** Reports any unfinished AU and closes. Does not flush a native decoder or synthesize silence. */
    finish(): readonly NeonAacResult[];
    /** Releases only codec state;does not stop microphone,recording or source connection. */ close(): void;
    stats(): NeonAacStats;
}
/** Independent bounded non-interleaved RFC3640 AAC-hbr AAC-LC AU extraction/reassembly.
 * Entire declared size plus final marker and consecutive same-timestamp fragments are required.
 * No reorder/retransmission queue,partial frame,PCM decode,resampling,playback or timestamp substitution.
 */
export declare function createNeonAacDepacketizer(options: NeonAacOptions): NeonAacDepacketizer;
export {};
