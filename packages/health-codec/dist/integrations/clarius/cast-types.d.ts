/** Exact field names from pinned Cast 13.1.0 cast_def.h, not the older prose/Python tuple API. */
export interface ClariusCastTgc {
    /** Native depth in mm. */ readonly depth: number;
    /** Native gain in dB. */ readonly gain: number;
}
export interface ClariusCastPosition {
    /** Signed int64 source nanoseconds; epoch unspecified. */ readonly tm: bigint;
    /** Native angular velocity in rad/s. */ readonly gx: number;
    readonly gy: number;
    readonly gz: number;
    /** Native gravity-normalized acceleration. */ readonly ax: number;
    readonly ay: number;
    readonly az: number;
    /** Header declares earth-field-normalized T/T; no Gauss conversion. */ readonly mx: number;
    readonly my: number;
    readonly mz: number;
    /** Native quaternion w/x/y/z, without normalization or display rotation. */ readonly qw: number;
    readonly qx: number;
    readonly qy: number;
    readonly qz: number;
}
export interface ClariusCastProcessedInfo {
    readonly width: number;
    readonly height: number;
    readonly bitsPerPixel: number;
    /** Full callback payload byte length, including compressed images. */ readonly imageSize: number;
    /** Native axial/lateral microns per pixel. */ readonly micronsPerPixel: number;
    /** Native image origin in microns. */ readonly originX: number;
    readonly originY: number;
    /** Signed int64 native timestamp, kept separate from host receipt time. */ readonly tm: bigint;
    readonly angle: number;
    /** Native frame rate, Hz. */ readonly fps: number;
    /** Native integer overlay flag; not coerced to boolean. */ readonly overlay: number;
    /** CusImageFormat: 0=32-bit ARGB, 1=8-bit gray, 2=JPEG, 3=PNG. */ readonly format: 0 | 1 | 2 | 3;
    /** All ten native slots; no count/active-curve inference. */ readonly tgc: readonly ClariusCastTgc[];
}
export interface ClariusCastRawInfo {
    readonly lines: number;
    readonly samples: number;
    readonly bitsPerSample: number;
    /** Native microns per sample / line. */ readonly axialSize: number;
    readonly lateralSize: number;
    /** Native MHz. */ readonly samplingRate: number;
    /** Native sound speed, m/s. */ readonly vsound: number;
    readonly tm: bigint;
    /** JPEG payload byte length, or 0 for uncompressed. */ readonly jpeg: number;
    /** Native RF/envelope flag. */ readonly rf: number;
    readonly angle: number;
    readonly fps: number;
    readonly tgc: readonly ClariusCastTgc[];
}
export interface ClariusCastSpectralInfo {
    readonly lines: number;
    readonly samples: number;
    readonly bitsPerSample: number;
    /** Native line acquisition period in seconds. */ readonly period: number;
    /** Native M-spectrum microns per sample. */ readonly micronsPerSample: number;
    /** Native PW velocity in m/s per sample. */ readonly velocityPerSample: number;
    /** Native PW/M flag. This struct has no timestamp field. */ readonly pw: number;
}
export type ClariusCastImage = {
    readonly kind: "processed";
    readonly info: ClariusCastProcessedInfo;
    readonly data: Uint8Array;
    readonly positions: readonly ClariusCastPosition[];
} | {
    readonly kind: "raw";
    readonly info: ClariusCastRawInfo;
    readonly data: Uint8Array;
    readonly positions: readonly ClariusCastPosition[];
} | {
    readonly kind: "spectral";
    readonly info: ClariusCastSpectralInfo;
    readonly data: Uint8Array;
};
export type ClariusCastEvent = ClariusCastImage | {
    readonly kind: "imu";
    readonly position: ClariusCastPosition;
} | {
    readonly kind: "ready";
    readonly stream: number;
    readonly timestamp: bigint;
    readonly size: number;
} | {
    readonly kind: "freeze";
    readonly state: number;
} | {
    readonly kind: "button";
    readonly button: number;
    readonly clicks: number;
} | {
    readonly kind: "progress";
    readonly progress: number;
} | {
    readonly kind: "error";
    readonly message: string;
};
/** JS-facing representation of the native callbacks. A native host must map pointers to valid views/objects
 * before invocation and keep them valid until return. No C pointer is accepted by this API.
 * These functions snapshot synchronously, return immediately, and never await a consumer on an SDK thread. */
export interface ClariusCastCallbacks {
    readonly newProcessedImageFn: (img: Uint8Array, nfo: ClariusCastProcessedInfo, npos: number, pos: readonly ClariusCastPosition[] | null) => void;
    readonly newRawImageFn: (img: Uint8Array, nfo: ClariusCastRawInfo, npos: number, pos: readonly ClariusCastPosition[] | null) => void;
    readonly newSpectralImageFn: (img: Uint8Array, nfo: ClariusCastSpectralInfo) => void;
    readonly newImuDataFn: (pos: ClariusCastPosition) => void;
    readonly newImageReadyFn: (stream: number, timestamp: bigint, size: number) => void;
    readonly freezeFn: (state: number) => void;
    readonly buttonFn: (btn: number, clicks: number) => void;
    readonly progressFn: (progress: number) => void;
    /** Diagnostic event, not automatically a fatal connection error. Host fatal faults use fail(). */
    readonly errorFn: (msg: string) => void;
    readonly fail: (error?: unknown) => void;
}
export interface ClariusCastLimits {
    /** Default 16MiB, maximum 64MiB. Checked before copying callback data. */ readonly maxFrameBytes?: number;
    /** Default 256, maximum 8192 positional samples per image. */ readonly maxPositions?: number;
    /** Default 16KiB, maximum 1MiB UTF-8 error text. */ readonly maxTextBytes?: number;
}
export interface ClariusCastHost {
    /** Exact structure contract attested by the host, not runtime SDK auto-detection. */ readonly headerVersion: "13.1.0";
    readonly closed: boolean;
    /** Must detach callbacks, disconnect and release owned resources. May return a native receipt. */ close(): unknown;
}
export interface ClariusCastDeviceOptions<Input, C extends ClariusCastHost> extends ClariusCastLimits {
    /** Explicitly load/connect an authorized native host here. Never invoked during import/construction.
     * Must honor lifetime abort and clean up partial native initialization on failure.
     * The returned concrete host tools remain on .api.connection(). */
    readonly connect: (input: Input, callbacks: ClariusCastCallbacks, signal: AbortSignal) => Promise<C>;
    /** Bounded callback ring: default4, maximum64 including consumer-held event. Overflow fails/cleans up. */
    readonly maxBufferedReadings?: number;
    /** Default32MiB, maximum64MiB, including frame bytes and bounded metadata estimate. */ readonly maxBufferedBytes?: number;
    /** Default true. false drops/counts data while no common reader owns the session. */ readonly bufferWhileIdle?: boolean;
}
