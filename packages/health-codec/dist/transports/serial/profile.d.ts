export interface SerialFrameCodec {
    frameBytes: number;
    sampleRateHz: number;
    channels: readonly {
        key: string;
        unit: string;
    }[];
    /** Decode one fixed-size frame directly into a batch; do not retain view/output references. */
    decodeFrame(view: DataView, offset: number, output: Float64Array[], sampleIndex: number): void;
}
export interface SerialProfile {
    create(settings: any): SerialFrameCodec;
}
export interface InterleavedSettings {
    sampleRateHz: number;
    channels: readonly {
        key: string;
        unit: string;
    }[];
    format: 'int16' | 'int24' | 'float32';
    littleEndian: boolean;
}
/** Explicitly configured, headerless fixed-width frames. Does not pretend to decode vendor protocols. */
export declare const interleavedProfile: SerialProfile;
export declare const serialProfiles: Readonly<Record<string, SerialProfile>>;
