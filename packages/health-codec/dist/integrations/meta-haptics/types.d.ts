import type { JsonValue } from "../../files/json.js";
/** Normalized design intent, not acceleration, force, or a clinical measurement. */
export interface MetaHapticEmphasis {
    readonly amplitude: number;
    readonly frequency: number;
}
export interface MetaHapticAmplitude {
    /** Clip-relative seconds, nonnegative and nondecreasing; duplicate times are retained. */
    readonly time: number;
    readonly amplitude: number;
    /** A transient at this point; amplitude must be at least the envelope amplitude. */
    readonly emphasis?: MetaHapticEmphasis;
}
export interface MetaHapticFrequency {
    readonly time: number;
    readonly frequency: number;
}
export interface MetaHapticMetadata {
    readonly author?: string;
    readonly editor?: string;
    readonly source?: string;
    readonly project?: string;
    readonly tags?: readonly string[];
    readonly description?: string;
    /** Unknown metadata is retained without assigning new behavior to it. */
    readonly [key: string]: JsonValue | undefined;
}
/** The source .haptic 1.0.0 tree; omitted frequency remains omitted. */
export interface MetaHapticFile {
    readonly version: {
        readonly major: 1;
        readonly minor: 0;
        readonly patch: 0;
    };
    readonly metadata: MetaHapticMetadata;
    readonly signals: {
        readonly continuous: {
            readonly envelopes: {
                readonly amplitude: readonly MetaHapticAmplitude[];
                readonly frequency?: readonly MetaHapticFrequency[];
            };
        };
    };
}
export interface MetaHapticClip {
    /** Immutable own-data snapshot. Source times and values are not rounded or resampled. */
    readonly file: MetaHapticFile;
    /** Exact original JSON text when supplied as text; null for object input. */
    readonly rawText: string | null;
    readonly durationSeconds: number;
    readonly emphasisCount: number;
}
export type MetaHapticShape = "saw" | "sine" | "square" | "triangle";
export interface MetaHapticEmphasisSettings {
    readonly output_frequency: number;
    readonly duration_ms: number;
    readonly shape: MetaHapticShape;
}
/** ACF settings use the native field names, including percentage units (0..100). */
export interface MetaHapticsAcfFile {
    readonly metadata: {
        readonly [key: string]: JsonValue;
    };
    readonly continuous: {
        readonly gain: number;
        /** Additional multiplicative gain during emphasis: 0 mutes, 1 leaves continuous unchanged. */
        readonly emphasis_ducking: number;
        readonly frequency_min: number;
        readonly frequency_max: number;
    };
    readonly emphasis: {
        readonly gain: number;
        /** Native C implementation uses percent: 100 fades to zero; 1 fades by one percent. */
        readonly fade_out_percent: number;
        readonly frequency_min: MetaHapticEmphasisSettings;
        readonly frequency_max: MetaHapticEmphasisSettings;
    };
}
export interface MetaHapticsAcf {
    readonly file: MetaHapticsAcfFile;
    readonly rawText: string | null;
}
export interface MetaHapticsRenderOptions {
    /** Result of readMetaHaptic. Unknown/future signal schemas are rejected before DSP. */
    readonly clip: MetaHapticClip;
    /** Result of readMetaHapticsAcf. No guessed or automatically selected actuator calibration. */
    readonly acf: MetaHapticsAcf;
    /** Signed waveform versus amplitude envelope. Both include emphasis and ducking. */
    readonly mode: "pcm" | "amplitude";
    /** Integer Hz, 1..48000. PCM requires a rate greater than twice every configured frequency. */
    readonly sampleRate: number;
}
