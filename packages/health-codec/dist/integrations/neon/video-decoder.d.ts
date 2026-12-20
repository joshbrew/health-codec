import type { HealthPayload } from "../../api/types.js";
import { NeonError, type NeonReading } from "./models.js";
import { type NeonH264Sensor } from "./h264.js";
import { type NeonH264AccessUnitOptions, type NeonH264AccessUnitOutput, type NeonH264AccessUnitRaw, type NeonH264AccessUnitStats, type NeonH264AccessUnitDiscardReason } from "./h264-access-units.js";
/** Standard WebCodecs constructors are host supplied on Node;no SDK/module is installed or imported. */
export interface NeonVideoDecoderConstructor {
    new (init: VideoDecoderInit): Pick<VideoDecoder, "configure" | "decode" | "flush" | "close">;
}
export interface NeonVideoChunkConstructor {
    new (init: EncodedVideoChunkInit): EncodedVideoChunk;
}
export type NeonVideoDiscardReason = NeonH264AccessUnitDiscardReason | "decoder-no-output" | "decoder-waiting-for-idr";
export interface NeonVideoRaw extends NeonH264AccessUnitRaw {
    /** Original encoded interpretation and exact NAL/parameter bytes;decoder chunk preparation does not edit these. */
    readonly accessUnit: NeonH264AccessUnitOutput;
}
interface VideoBase {
    readonly sensor: NeonH264Sensor;
    readonly ssrc: number;
    readonly rtpTimestamp: number;
    readonly timestampUnixNs: bigint | undefined;
}
export interface NeonRgbaVideo extends VideoBase {
    readonly kind: "rgba";
    readonly format: "rgba8";
    readonly width: number;
    readonly height: number;
    readonly stride: number;
    readonly pixels: Uint8Array;
    readonly codec: string;
    /** Signed unwrapped RTP ticks relative to this decoder generation's first picture. Not UTC. */
    readonly relativeRtpTicks: bigint;
    /** floor(relativeRtpTicks*1e6/90000),matching the native VideoFrame timestamp. Not UTC. */
    readonly decoderTimestampUs: number;
    readonly decoderGeneration: number;
    readonly decoderGeometry: Readonly<{
        codedWidth: number;
        codedHeight: number;
        visibleRect: Readonly<{
            x: number;
            y: number;
            width: number;
            height: number;
        }>;
        displayWidth: number;
        displayHeight: number;
    }>;
    readonly decoderColorSpace: Readonly<{
        primaries: string | null;
        transfer: string | null;
        matrix: string | null;
        fullRange: boolean | null;
    }>;
}
export type NeonVideoOutput = NeonRgbaVideo | (VideoBase & {
    readonly kind: "discard";
    readonly reason: NeonVideoDiscardReason;
});
export type NeonVideoResult = HealthPayload<NeonVideoOutput, NeonVideoRaw>;
export interface NeonVideoDecoderOptions extends NeonH264AccessUnitOptions {
    /** Serialized consumer credit. Resolve only when ready for more;signal aborts on close/failure. */
    readonly onResult: (result: NeonVideoResult, signal: AbortSignal) => void | Promise<void>;
    /** Default8,max32 AUs retained across codec delay,copy and consumer credit. */
    readonly maxPendingPictures?: number;
    /** Default32MiB,max256MiB encoded NAL/RTP/parameter retention including a conservative metadata allowance. */
    readonly maxPendingBytes?: number;
    /** Default64MiB,max256MiB per visible RGBA image. Actual coded dimensions also capped at8192 each. */
    readonly maxOutputBytes?: number;
    /** Default10s,max120s per operation and from picture admission through consumer credit;includes idle decoder delay. */
    readonly timeoutMs?: number;
    readonly hardwareAcceleration?: "no-preference" | "prefer-hardware" | "prefer-software";
    /** Optional lifetime cancellation;pre-aborted construction rejects without loading a codec. */
    readonly signal?: AbortSignal;
    /** Defaults are looked up only when the first eligible picture is submitted. */
    readonly VideoDecoder?: NeonVideoDecoderConstructor;
    readonly EncodedVideoChunk?: NeonVideoChunkConstructor;
}
export interface NeonVideoDecoderStats {
    readonly assembler: NeonH264AccessUnitStats;
    readonly submittedPictures: number;
    readonly deliveredPictures: number;
    readonly pendingPictures: number;
    readonly pendingBytes: number;
    readonly decoderGenerations: number;
}
export interface NeonVideoDecoder {
    readonly closed: boolean;
    /** Stored sanitized asynchronous codec/consumer/deadline failure;next operation rejects it. */
    readonly error: NeonError | undefined;
    /** One operation at a time,no caller-operation queue. Native readings are snapshotted before awaiting credit.
     * Resolution means admitted,not necessarily decoded/delivered;native codecs may delay output until later pictures.
     */
    push(reading: NeonReading<NeonH264Sensor>, request?: {
        readonly signal?: AbortSignal;
    }): Promise<void>;
    expire(request?: {
        readonly signal?: AbortSignal;
    }): Promise<void>;
    /** Process explicit final syntax,flush already delimited pictures,report missing outputs/final discard,then close. */
    finish(request?: {
        readonly signal?: AbortSignal;
    }): Promise<void>;
    /** Synchronous release;does not stop the camera/upstream handle or wait for an uncooperative host callback. */
    close(): void;
    stats(): NeonVideoDecoderStats;
}
/** Opt-in streaming H264→RGBA WebCodecs coordinator on the existing native readings.
 * Native prediction/reorder state persists between pictures. No per-picture flush,no auto download,no inferred UTC.
 * Use in an existing acquisition/module worker to keep copy/conversion and callbacks off the UI thread.
 */
export declare function createNeonVideoDecoder(input: NeonVideoDecoderOptions): NeonVideoDecoder;
export {};
