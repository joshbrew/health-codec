import type { HealthPayload } from "../../api/types.js";
import { type PupilCoreMessage } from "./models.js";
import { type PupilCoreYuvProfile, type PupilCorePlanarYuv } from "./yuv.js";
export interface PupilCoreImageLimits {
    /** Native multipart budget including metadata. Default16MiB,max64MiB. */ readonly maxMessageBytes?: number;
    /** Width*height bound, checked before allocating pixels or opening a JPEG decoder. Default8Mi,max64Mi pixels. */ readonly maxPixels?: number;
    /** RGBA allocation bound. Default32MiB,max256MiB. */ readonly maxOutputBytes?: number;
}
export interface PupilCoreImageOptions extends PupilCoreImageLimits {
    /** Explicit source layout/color policy for native format:'yuv'. Omit to retain opaque bytes. Never autodetected. */
    readonly yuvProfile?: PupilCoreYuvProfile;
}
interface ImageBase {
    readonly width: number;
    readonly height: number;
    readonly index: number;
    /** Unchanged Pupil Time seconds; not UTC or a WebCodecs timestamp. */ readonly timestamp: number;
    readonly topic: string;
}
export type PupilCoreImage = ImageBase & (({
    readonly format: "yuv-planar8";
} & PupilCorePlanarYuv) | {
    readonly format: "gray8";
    readonly stride: number;
    readonly pixels: Uint8Array;
} | {
    readonly format: "bgr24";
    readonly stride: number;
    readonly pixels: Uint8Array;
} | {
    readonly format: "jpeg";
    readonly encoded: Uint8Array;
    readonly precision: 8;
    readonly components: 1 | 3;
    readonly coding: "baseline" | "progressive";
} | {
    readonly format: "opaque";
    readonly sourceFormat: string;
    readonly attachments: readonly Uint8Array[];
});
export interface PupilCoreRgbaImage extends ImageBase {
    readonly format: "rgba8";
    readonly stride: number;
    readonly pixels: Uint8Array;
    /** Byte permutation/replication for raw inputs; browser-defined JPEG conversion otherwise. */
    readonly conversion: "gray-replication" | "bgr-permutation" | "webcodecs-jpeg" | "yuv-jpeg-bt601-nearest";
    /** Explicit caller-selected interpretation;native metadata remains unchanged in raw. */
    readonly yuvProfile?: PupilCoreYuvProfile;
    /** Decoder-reported source color metadata, not a calibration or an inferred raw-camera color profile. */
    readonly decoderColorSpace?: Readonly<{
        primaries: string | null;
        transfer: string | null;
        matrix: string | null;
        fullRange: boolean | null;
    }>;
}
export type PupilCoreImageReading = HealthPayload<PupilCoreImage, PupilCoreMessage<"frame">>;
export type PupilCoreRgbaReading = HealthPayload<PupilCoreRgbaImage, PupilCoreMessage<"frame">>;
export declare function coreImageLimits(input?: PupilCoreImageLimits): {
    maxMessageBytes: number;
    maxPixels: number;
    maxOutputBytes: number;
};
/** Internal canonical options snapshot,also serialized unchanged to the reusable image worker. */
export declare function coreImageOptions(input?: PupilCoreImageOptions): {
    maxMessageBytes: number;
    maxPixels: number;
    maxOutputBytes: number;
    yuvProfile?: PupilCoreYuvProfile | undefined;
};
/** Snapshot the authoritative native multipart bytes and inspect the declared image layout.
 * BGR/gray must be tightly packed single attachments per the audited publisher/helper contract.
 * Generic YUV stays opaque unless an explicit audited source profile is supplied;custom formats remain opaque.
 * Does not mutate inputs,decode JPEG,flip axes,change clocks or enable publishing.
 */
export declare function readPupilCoreImage(input: PupilCoreMessage<"frame">, options?: PupilCoreImageOptions): PupilCoreImageReading;
/** Explicit raw gray/BGR→RGBA byte expansion. JPEG requires the optional browser decoder;
 * YUV requires an explicit source profile with RGBA policy;custom formats remain opaque. Alpha is255,no axis changes.
 * Allocation is bounded; caller owns returned bytes and complete unchanged native message.
 */
export declare function pupilCoreImageToRgba(input: PupilCoreMessage<"frame">, options?: PupilCoreImageOptions): PupilCoreRgbaReading;
/** Internal conversion after the owned native snapshot has already been validated. */
export declare function coreImageToRgba(reading: PupilCoreImageReading, maxOutputBytes: number): PupilCoreRgbaReading;
export {};
