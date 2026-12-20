import { type PupilCoreMessage } from "./models.js";
import { type PupilCoreImageOptions, type PupilCoreRgbaReading } from "./media.js";
/** Structural WebCodecs types keep the image backend optional on Node/older browsers.
 * Injection must implement the standard API; no module is installed or downloaded.
 */
export interface PupilCoreDecodedImage {
    readonly codedWidth: number;
    readonly codedHeight: number;
    readonly displayWidth: number;
    readonly displayHeight: number;
    readonly colorSpace?: {
        readonly primaries: string | null;
        readonly transfer: string | null;
        readonly matrix: string | null;
        readonly fullRange: boolean | null;
    };
    copyTo(destination: Uint8Array, options: {
        format: "RGBA";
        layout: readonly {
            offset: number;
            stride: number;
        }[];
    }): Promise<unknown>;
    close(): void;
}
export interface PupilCoreImageDecoderBackend {
    readonly tracks: {
        readonly ready: Promise<unknown>;
    };
    decode(options: {
        frameIndex: 0;
        completeFramesOnly: true;
    }): Promise<{
        readonly image: PupilCoreDecodedImage;
        readonly complete: boolean;
    }>;
    close(): void;
}
export interface PupilCoreImageDecoderConstructor {
    new (options: {
        data: Uint8Array;
        type: "image/jpeg";
        colorSpaceConversion: "none";
        preferAnimation: false;
    }): PupilCoreImageDecoderBackend;
}
export interface PupilCoreImageDecoderOptions extends PupilCoreImageOptions {
    /** Default10s,max120s whole decode deadline; late resources are closed and never delivered. */ readonly timeoutMs?: number;
    /** Explicit host backend override; otherwise use global ImageDecoder when decode is requested. */ readonly ImageDecoder?: PupilCoreImageDecoderConstructor;
}
export interface PupilCoreImageDecoder {
    readonly closed: boolean;
    /** One in-flight operation,no queue. Snapshot native bytes before awaiting. Failure/abort/deadline closes this decoder. */
    decode(message: PupilCoreMessage<"frame">, options?: {
        readonly signal?: AbortSignal;
    }): Promise<PupilCoreRgbaReading>;
    close(): void;
}
/** Opt-in gray/BGR expansion and browser WebCodecs JPEG→RGBA. Inert construction/import.
 * Run in an acquisition/module worker for high-rate frames. Every native VideoFrame and
 * ImageDecoder is closed on success,failure,cancel,timeout or late completion.
 * This does not control Core publishing or infer optical/color calibration.
 */
export declare function createPupilCoreImageDecoder(input?: PupilCoreImageDecoderOptions): PupilCoreImageDecoder;
