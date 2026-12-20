import { type SourceIdentity } from "../../core/index.js";
import type { HealthPayload } from "../../api/types.js";
import { type NeonReading, type NeonStreamDescriptor } from "./models.js";
export type NeonH264Sensor = "world" | "eyes";
export interface NeonH264Configuration {
    /** RFC6184 default0 when fmtp omits the parameter; interleaved mode2 is unsupported. */ readonly packetizationMode: 0 | 1;
    /** Signaled six-digit profile/constraint/level string,not inferred by parsing SPS. */ readonly profileLevelId: string | undefined;
    /** Signaled RFC6381 avc1 string,undefined without profile-level-id; not a decoder-support claim. */ readonly codec: string | undefined;
    /** Owned SDP parameter-set NAL bytes,not automatically inserted into received media. */ readonly parameterSets: readonly Uint8Array[];
    /** Case-folded parameter names with exact trimmed values; full original fmtp stays in descriptor. */ readonly attributes: Readonly<Record<string, string>>;
}
/** Parse explicit H264/90000 video SDP parameters,without inventing dimensions,frame rate or decoder configuration. */
export declare function parseNeonH264Configuration(descriptor: NeonStreamDescriptor): NeonH264Configuration;
export interface NeonH264Nal {
    readonly type: number;
    readonly referenceIdc: number;
    /** Complete native H264 NAL,including its one-byte header and original emulation-prevention bytes. Not decoded pixels. */ readonly bytes: Uint8Array;
}
export type NeonH264DiscardReason = "sequence-gap" | "fragment-expired" | "timestamp-changed" | "fragment-interrupted" | "orphan-fragment" | "duplicate" | "reordered" | "forbidden-bit" | "reserved-type" | "end-of-input";
export interface NeonH264Sequence {
    readonly status: "first" | "next" | "gap" | "duplicate" | "reordered";
    readonly missing: number;
}
interface OutputBase {
    readonly sensor: NeonH264Sensor;
    readonly ssrc: number;
    readonly rtpTimestamp: number;
    /** Last contributing RTP marker only; never proof of a complete video access unit or picture. */ readonly marker: boolean;
    /** First contributing reading's native clock evidence;undefined stays undefined even if a later packet gains an anchor. */ readonly timestampUnixNs: bigint | undefined;
    readonly sequence: NeonH264Sequence;
}
export type NeonH264Output = OutputBase & ({
    readonly kind: "nal-units";
    readonly packetization: "single" | "stap-a" | "fu-a";
    readonly units: readonly NeonH264Nal[];
} | {
    readonly kind: "discard";
    readonly reason: NeonH264DiscardReason;
});
export interface NeonH264Raw {
    readonly source: Readonly<SourceIdentity>;
    readonly descriptor: NeonStreamDescriptor;
    /** Owned exact contributing/affected packets,individual receipt/native timestamps and anchors. */ readonly readings: readonly NeonReading<NeonH264Sensor>[];
}
export type NeonH264Result = HealthPayload<NeonH264Output, NeonH264Raw>;
export interface NeonH264Options {
    readonly source: SourceIdentity;
    readonly descriptor: NeonStreamDescriptor;
    /** Optional explicit SSRC;otherwise the first accepted packet pins it for this lifetime. */ readonly expectedSsrc?: number;
    /** Default8MiB,max32MiB. */ readonly maxNalBytes?: number;
    /** Default8MiB,max32MiB aggregate complete RTP bytes retained for one fragmented NAL. */ readonly maxRetainedBytes?: number;
    /** Default4096,max65536 fragments per NAL,including empty FU payloads. */ readonly maxFragments?: number;
    /** Default128,max4096 members in a STAP-A. */ readonly maxAggregationUnits?: number;
    /** Default2s,max120s whole fragmented-NAL age;incoming fragments never renew it. */ readonly maxFragmentAgeMs?: number;
    /** Monotonic host clock for fragment age only;not a replacement for any source clock. */ readonly clock?: () => number;
}
export interface NeonH264Stats {
    readonly receivedPackets: number;
    readonly emittedUnits: number;
    readonly discardedPackets: number;
    readonly discardedFragments: number;
    readonly missingSequenceNumbers: number;
    readonly duplicatePackets: number;
    readonly reorderedPackets: number;
    readonly ignoredReservedFuBits: number;
    readonly pendingPackets: number;
    readonly pendingBytes: number;
    readonly pendingNalBytes: number;
}
export interface NeonH264Depacketizer {
    readonly closed: boolean;
    /** Snapshot one native reading. Emits complete NALs/discard records;pending FU-A returns an empty list.
     * No reordering/retransmission queue or partial-NAL output. Malformed/unsupported/ownership/budget errors are terminal.
     */ push(reading: NeonReading<NeonH264Sensor>): readonly NeonH264Result[];
    /** Explicitly expire a pending fragment using the host monotonic clock;no background timer. */ expire(): readonly NeonH264Result[];
    /** Emit an end-of-input discard for any pending fragment,then close. Never fabricates a completed NAL. */ finish(): readonly NeonH264Result[];
    /** Release pending state without delivering it;does not stop the upstream camera or connection. */ close(): void;
    stats(): NeonH264Stats;
}
/** Independent RFC6184 single/non-interleaved H264 NAL reassembly. Transport markers do not identify
 * complete pictures;SPS/PPS parsing,access-unit assembly,entropy decoding,audio and vendor tunnels are separate.
 */
export declare function createNeonH264Depacketizer(input: NeonH264Options): NeonH264Depacketizer;
/** Explicit four-byte-start-code concatenation of complete NALs. No SPS/PPS insertion,access-unit inference or codec decode. */
export declare function neonH264AnnexB(units: readonly NeonH264Nal[], maxBytes?: number): Uint8Array;
export {};
