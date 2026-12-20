import type { HealthPayload } from "../../api/types.js";
import { type NeonReading } from "./models.js";
import { type NeonH264Options, type NeonH264Raw, type NeonH264Nal, type NeonH264Sensor, type NeonH264Stats, type NeonH264DiscardReason } from "./h264.js";
import { type NeonH264SequenceHeader, type NeonH264PictureHeader, type NeonH264SliceHeader } from "./h264-headers.js";
export interface NeonH264AccessUnitOptions extends NeonH264Options {
    /** Default16MiB,max64MiB of NAL bytes plus unique retained RTP bytes per pending access unit. */
    readonly maxAccessUnitBytes?: number;
    /** Default1024,max4096 complete NALs per access unit,including non-VCL prefixes. */
    readonly maxAccessUnitNals?: number;
    /** Default8192,max65536 unique RTP readings per access unit. */
    readonly maxAccessUnitPackets?: number;
    /** Default2s,max120s whole access-unit age;explicit expire()/push() check,no timer. */
    readonly maxAccessUnitAgeMs?: number;
    /** Default64KiB,max1MiB private active parameter-set NAL cache;each SPS/PPS max8192 bytes. */
    readonly maxParameterSetBytes?: number;
}
export type NeonH264AccessUnitDiscardReason = NeonH264DiscardReason | "access-unit-expired" | "waiting-for-idr" | "missing-parameter-set" | "incomplete-access-unit" | "no-picture";
export type NeonH264AccessUnitBoundary = {
    readonly kind: "next-picture" | "non-vcl" | "end-sequence" | "end-stream";
    readonly nalType: number;
};
interface AccessUnitBase {
    readonly sensor: NeonH264Sensor;
    readonly ssrc: number;
    /** First VCL reading for a picture;first affected reading for a discard. Never a receipt-time substitution. */
    readonly rtpTimestamp: number;
    readonly timestampUnixNs: bigint | undefined;
    readonly units: readonly NeonH264Nal[];
}
export type NeonH264AccessUnitOutput = AccessUnitBase & ({
    readonly kind: "access-unit";
    readonly boundary: NeonH264AccessUnitBoundary;
    /** IDR syntax type only;not proof of valid macroblocks or a decoder-support claim. */
    readonly idr: boolean;
    readonly firstSlice: NeonH264SliceHeader;
    readonly lastSlice: NeonH264SliceHeader;
    readonly sequence: NeonH264SequenceHeader;
    readonly picture: NeonH264PictureHeader;
    /** Exact active SPS/PPS snapshots,separate from units. Nothing is injected into native media. */
    readonly parameterSets: Readonly<{
        sequence: Uint8Array;
        picture: Uint8Array;
    }>;
} | {
    readonly kind: "discard";
    readonly reason: NeonH264AccessUnitDiscardReason;
});
export interface NeonH264AccessUnitRaw extends NeonH264Raw {
    /** Next-picture/non-VCL boundary evidence belongs to the following AU and is kept separately. */
    readonly boundaryReadings: readonly NeonReading<NeonH264Sensor>[];
}
export type NeonH264AccessUnitResult = HealthPayload<NeonH264AccessUnitOutput, NeonH264AccessUnitRaw>;
export interface NeonH264AccessUnitStats {
    readonly transport: NeonH264Stats;
    readonly emittedAccessUnits: number;
    readonly discardedAccessUnits: number;
    readonly waitingForIdr: boolean;
    readonly pendingNals: number;
    readonly pendingPackets: number;
    readonly pendingBytes: number;
    readonly parameterSetBytes: number;
}
export interface NeonH264AccessUnitAssembler {
    readonly closed: boolean;
    /** Native RTP reading in;zero or more boundary-delimited AVC access units/discards out.
     * Same source/PT/SSRC/descriptor and transport checks as the NAL helper. Terminal faults close both layers.
     */
    push(reading: NeonReading<NeonH264Sensor>): readonly NeonH264AccessUnitResult[];
    expire(): readonly NeonH264AccessUnitResult[];
    /** A live stop is not proof of the last picture's end. Discard an unterminated AU;explicit EOS syntax may finish it. */
    finish(): readonly NeonH264AccessUnitResult[];
    close(): void;
    stats(): NeonH264AccessUnitStats;
}
/** Independent ITU H2647.4.1.2.3/4 progressive AVC assembler. It never uses RTP marker/timestamp as a picture boundary.
 * Starts at an in-order IDR first slice;after observed loss,requires fresh in-band SPS/PPS and another IDR.
 * Syntax boundaries do not certify entropy/macroblock completeness;use an explicit decoder for pixels.
 */
export declare function createNeonH264AccessUnitAssembler(options: NeonH264AccessUnitOptions): NeonH264AccessUnitAssembler;
export {};
