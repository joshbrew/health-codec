/** Apple's AHAP JSON, not a health-codec playback protocol. Unknown JSON fields survive. */
export type AhapJson = null | boolean | number | string | readonly AhapJson[] | AhapFields;
export interface AhapFields {
    readonly [key: string]: AhapJson | undefined;
}
/** Open strings retain future native identifiers while offering known-name completions. */
export type AhapEventType = "HapticTransient" | "HapticContinuous" | "AudioContinuous" | "AudioCustom" | (string & {});
export type AhapEventParameterId = "HapticIntensity" | "HapticSharpness" | "AttackTime" | "DecayTime" | "ReleaseTime" | "Sustained" | "AudioBrightness" | "AudioPan" | "AudioPitch" | "AudioVolume" | (string & {});
export type AhapDynamicParameterId = "HapticIntensityControl" | "HapticSharpnessControl" | "HapticAttackTimeControl" | "HapticDecayTimeControl" | "HapticReleaseTimeControl" | "AudioBrightnessControl" | "AudioPanControl" | "AudioPitchControl" | "AudioVolumeControl" | "AudioAttackTimeControl" | "AudioDecayTimeControl" | "AudioReleaseTimeControl" | (string & {});
export interface AhapEventParameter extends AhapFields {
    readonly ParameterID?: AhapEventParameterId;
    /** Native normalized parameter value, not a duration in seconds. Never clamped here. */
    readonly ParameterValue?: number;
}
export interface AhapEvent extends AhapFields {
    readonly EventType?: AhapEventType;
    /** Seconds relative to the pattern start. Omission remains omission. */
    readonly Time?: number;
    /** Native seconds; no synthesized duration for transient or custom audio events. */
    readonly Duration?: number;
    readonly EventParameters?: readonly AhapEventParameter[];
    /** Opaque native bundle resource path. This codec never opens or fetches it. */
    readonly EventWaveformPath?: string;
    readonly EventWaveformLoopEnabled?: boolean;
    readonly EventWaveformUseVolumeEnvelope?: boolean;
}
export interface AhapDynamicParameter extends AhapFields {
    readonly ParameterID?: AhapDynamicParameterId;
    readonly ParameterValue?: number;
    /** Seconds relative to the pattern start. */
    readonly Time?: number;
}
export interface AhapControlPoint extends AhapFields {
    /** Seconds relative to this curve's Time, not absolute pattern time. */
    readonly Time?: number;
    readonly ParameterValue?: number;
}
export interface AhapParameterCurve extends AhapFields {
    readonly ParameterID?: AhapDynamicParameterId;
    /** Seconds relative to the pattern start. Curves affect the whole pattern. */
    readonly Time?: number;
    readonly ParameterCurveControlPoints?: readonly AhapControlPoint[];
}
/** Optional native fields allow inspection of incomplete/future files; issues report omissions. */
export interface AhapPatternEntry extends AhapFields {
    readonly Event?: AhapEvent;
    readonly Parameter?: AhapDynamicParameter;
    readonly ParameterCurve?: AhapParameterCurve;
}
export interface AhapDocument extends AhapFields {
    readonly Version?: number;
    readonly Pattern: readonly AhapPatternEntry[];
}
export interface AhapLimits {
    /** UTF-8 bytes. Default 1 MiB, hard ceiling 16 MiB. */
    readonly maxBytes?: number;
    /** JSON keys and values, default 100000, hard ceiling 2000000. */
    readonly maxValues?: number;
    /** JSON container nesting; default 32, hard ceiling 64. */
    readonly maxDepth?: number;
    /** Pattern entries, default 4096, hard ceiling 100000. */
    readonly maxEntries?: number;
    /** Total curve points across the document, default 16384, hard ceiling 1000000. */
    readonly maxControlPoints?: number;
    /** Retained diagnostics, default 256, hard ceiling 4096. Zero suppresses details. */
    readonly maxIssues?: number;
}
export type AhapIssueCode = "missing-field" | "out-of-range" | "unknown-event-type" | "unknown-parameter-id" | "unknown-entry" | "ambiguous-entry" | "curve-time-order";
/** Only fixed field names and numeric indexes; never source text, paths or parameter values. */
export interface AhapIssue {
    readonly code: AhapIssueCode;
    readonly field?: "Version" | "EventType" | "Time" | "Duration" | "ParameterID" | "ParameterValue" | "ParameterCurveControlPoints" | "EventWaveformPath";
    readonly entryIndex?: number;
    readonly parameterIndex?: number;
    readonly controlPointIndex?: number;
}
export interface AhapInspection {
    readonly format: "apple-ahap";
    /** Exact supplied string, including whitespace, escapes and numeric spellings. */
    readonly rawText: string;
    /** Frozen, null-prototype JSON objects; native fields/omissions/extensions unchanged. */
    readonly raw: AhapDocument;
    readonly summary: {
        readonly entries: number;
        readonly events: number;
        readonly parameters: number;
        readonly curves: number;
        readonly controlPoints: number;
        /** Exact strings in event order, including duplicates. No resource resolution. */
        readonly waveformPaths: readonly string[];
    };
    /** Advisory only. Core Haptics remains the authority on runtime acceptance/defaults. */
    readonly issues: readonly AhapIssue[];
    readonly issuesTruncated: boolean;
}
