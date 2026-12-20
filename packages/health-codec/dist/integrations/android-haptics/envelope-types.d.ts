import type { AndroidVibratorFiniteEffect } from "./vibrator-types.js";
/** Native float results remain numbers; non-finite values use exact JSON-safe SDK spellings. */
export type AndroidVibratorFloat = number | "NaN" | "Infinity" | "-Infinity";
/** Java long: safe integers remain numbers; larger signed64-bit values use canonical decimal strings. */
export type AndroidVibratorLong = number | `${bigint}`;
/** SDK37.2 Preset IDs:CLICK1,TICK7,LOW_TICK8. These are not createPredefined IDs. */
export type AndroidVibratorPresetId = 1 | 7 | 8;
export type AndroidVibratorEnvelope = {
    readonly kind: "basic-envelope";
    /** SDK36+, omitted native default uses first point's sharpness. */ readonly initialSharpness?: number;
    readonly points: readonly {
        /** Perceived strength [0,1]; the final point must explicitly be0. SDK starts at0. */
        readonly intensity: number;
        /** Crispness [0,1], mapped by Android to the target's supported frequency range. */
        readonly sharpness: number;
        /** Positive integer ms to transition from the previous point; native hardware bounds are queried separately. */
        readonly durationMs: number;
    }[];
} | {
    readonly kind: "waveform-envelope";
    /** Positive native float Hz; omission preserves Android's first-control-point default. */
    readonly initialFrequencyHz?: number;
    readonly points: readonly {
        /** Linear native output strength [0,1]; distinct from basic-envelope perceived intensity. */
        readonly amplitude: number;
        /** Positive Hz. Android may decline out-of-range frequencies; no clipping or JS fallback. */
        readonly frequencyHz: number;
        /** Positive integer transition ms. Waveform endpoints are not rewritten to zero amplitude. */
        readonly durationMs: number;
    }[];
};
/** SDK37.2+ elements retain caller order; Android validates overlap and native timing. */
export type AndroidVibratorTimelineElement = {
    readonly kind: "preset";
    readonly startTimeMs: number;
    readonly id: AndroidVibratorPresetId;
    /** Native perceptual scale [0,1]; omission uses Preset.create(id)'s SDK default. */
    readonly scale?: number;
} | {
    readonly kind: "envelope";
    readonly startTimeMs: number;
    readonly envelope: AndroidVibratorEnvelope;
} | {
    readonly kind: "events";
    readonly startTimeShiftMs: number;
    /** Native build(effect).getEvents(), without invented Event accessors. */ readonly effect: AndroidVibratorFiniteEffect;
};
export interface AndroidVibratorTimelineBase {
    readonly kind: "timeline";
    /** Native Builder(effect) copy constructor. Repeating sources are prohibited by SDK. */ readonly initialEffect?: AndroidVibratorFiniteEffect;
    /** Up to256 ordered native additions. SDK checks overlaps; the wrapper does not sort or estimate timing. */
    readonly elements: readonly AndroidVibratorTimelineElement[];
}
export interface AndroidVibratorFiniteTimeline extends AndroidVibratorTimelineBase {
    readonly repeat?: never;
}
export interface AndroidVibratorTimeline extends AndroidVibratorTimelineBase {
    /** Native setRepeatingEffect called last. No JS timer loop or duration estimate. */
    readonly repeat?: {
        readonly startTimeMs: number;
        readonly effect: AndroidVibratorFiniteEffect;
        /** Positive integer ms per cycle, including trailing silence; SDK checks source duration compatibility. */
        readonly cycleDurationMs: number;
    };
}
export interface AndroidVibratorEnvelopeInfo {
    readonly supported: boolean;
    /** Native hardware control-point capacity, not the library's256-point DTO bound; SDK may split longer envelopes. */
    readonly maxSize: number;
    readonly minControlPointDurationMs: AndroidVibratorLong;
    readonly maxControlPointDurationMs: AndroidVibratorLong;
    readonly maxDurationMs: AndroidVibratorLong;
}
export interface AndroidVibratorFrequencyRequest {
    /** Up to64 ordered samples; duplicates retained. Native float Hz, no clipping to hardware range. */ readonly frequenciesHz?: readonly number[];
    /** Up to64 native range queries in Gs. An unattainable threshold returns a native null range. */ readonly minimumOutputAccelerationsGs?: readonly number[];
}
export interface AndroidVibratorFrequencyResponse {
    readonly session: string;
    readonly nativeTimeMs: number;
    readonly resonantFrequencyHz: AndroidVibratorFloat;
    readonly qFactor: AndroidVibratorFloat;
    readonly envelope: AndroidVibratorEnvelopeInfo;
    /** Native null when independent frequency control has no profile. */
    readonly profile: null | {
        readonly minFrequencyHz: AndroidVibratorFloat;
        readonly maxFrequencyHz: AndroidVibratorFloat;
        readonly maxOutputAccelerationGs: AndroidVibratorFloat;
        /** Ordered SparseArray keys and SDK values; never converted to a dense frequency grid. */
        readonly frequenciesOutputAcceleration: readonly {
            readonly frequencyHz: number;
            readonly maxOutputAccelerationGs: AndroidVibratorFloat;
        }[];
        readonly samples: readonly {
            readonly frequencyHz: number;
            readonly outputAccelerationGs: AndroidVibratorFloat;
        }[];
        readonly ranges: readonly {
            readonly minimumOutputAccelerationGs: number;
            readonly frequencyRangeHz: null | {
                readonly lower: AndroidVibratorFloat;
                readonly upper: AndroidVibratorFloat;
            };
        }[];
    };
}
export type AndroidVibratorPresetResult = {
    readonly id: AndroidVibratorPresetId;
    readonly supported: false;
} | {
    readonly id: AndroidVibratorPresetId;
    readonly supported: true;
    /** Unrounded native java.time.Duration fields, not measured completion. */ readonly duration: {
        readonly seconds: AndroidVibratorLong;
        /** Native Duration nanosecond adjustment [0,999999999], never rounded to milliseconds. */
        readonly nano: number;
    };
};
export interface AndroidVibratorPresetResponse {
    readonly session: string;
    readonly presets: readonly AndroidVibratorPresetResult[];
}
