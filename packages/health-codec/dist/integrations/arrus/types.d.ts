/** Explicit bridge protocol, not an ARRUS-native wire format. */
export declare class UltrasoundError extends Error {
    readonly code: "input" | "format" | "bounds" | "unsupported" | "truncated" | "busy" | "closed" | "aborted" | "timeout" | "io" | "ownership";
    constructor(code: "input" | "format" | "bounds" | "unsupported" | "truncated" | "busy" | "closed" | "aborted" | "timeout" | "io" | "ownership");
}
/** Special values in native metadata are tagged rather than rounded or replaced by null. */
export type UltrasoundNumber = number | {
    readonly $float: "nan" | "inf" | "-inf";
} | {
    readonly $float64: string;
} | {
    readonly $integer: string;
};
export type UltrasoundJson = null | boolean | string | number | readonly UltrasoundJson[] | {
    readonly [key: string]: UltrasoundJson;
};
export interface ArrusTagged {
    readonly $type: string;
}
export interface ArrusAperture extends ArrusTagged {
    /** Fractional element index or physical center [m]; mutually exclusive in ARRUS. */
    readonly center_element: UltrasoundNumber | null;
    readonly center: UltrasoundNumber | null;
    readonly size: UltrasoundNumber | null;
}
export interface ArrusPulse extends ArrusTagged {
    /** Hz. */ readonly center_frequency: UltrasoundNumber;
    readonly n_periods: UltrasoundNumber;
    readonly inverse: boolean;
    readonly amplitude_level: UltrasoundNumber;
}
export interface ArrusWaveform extends ArrusTagged {
    readonly segments: readonly (ArrusTagged & {
        readonly duration: readonly UltrasoundNumber[];
        readonly state: readonly UltrasoundNumber[];
    })[];
    readonly n_repeats: readonly UltrasoundNumber[];
}
export interface ArrusTx extends ArrusTagged {
    readonly aperture: readonly (boolean | 0 | 1)[] | ArrusAperture;
    readonly excitation: ArrusPulse | ArrusWaveform;
    /** Seconds, one per active element; null when focus/angle/speed_of_sound were supplied. */ readonly delays: readonly UltrasoundNumber[] | null;
    /** Metres; +inf denotes a plane wave. */ readonly focus: UltrasoundNumber | null;
    /** Radians. */ readonly angle: UltrasoundNumber | null;
    /** Assumed m/s; not a calibrated tissue measurement. */ readonly speed_of_sound: UltrasoundNumber | null;
    readonly placement: string;
}
export interface ArrusRx extends ArrusTagged {
    readonly aperture: readonly (boolean | 0 | 1)[] | ArrusAperture;
    /** Half-open source sample indices; null when another range was requested. */ readonly sample_range: readonly UltrasoundNumber[] | null;
    readonly downsampling_factor: UltrasoundNumber;
    readonly padding: readonly UltrasoundNumber[];
    readonly init_delay: string;
    readonly placement: string;
    readonly depth_range: readonly UltrasoundNumber[] | null;
    readonly time_range: readonly UltrasoundNumber[] | null;
}
export interface ArrusTxRxSequence extends ArrusTagged {
    readonly ops: readonly (ArrusTagged & {
        readonly tx: ArrusTx | {
            readonly $set: readonly ArrusTx[];
        };
        readonly rx: ArrusRx;
        readonly pri: UltrasoundNumber;
    })[];
    readonly tgc_curve: readonly UltrasoundNumber[];
    readonly sri: UltrasoundNumber | null;
    readonly n_repeats: UltrasoundNumber;
    readonly name: string | null;
}
export interface ArrusProbeModel extends ArrusTagged {
    readonly model_id: ArrusTagged & {
        readonly manufacturer: string;
        readonly name: string;
    };
    readonly n_elements: UltrasoundNumber;
    readonly pitch: UltrasoundNumber;
    readonly curvature_radius: UltrasoundNumber;
    readonly tx_frequency_range: readonly UltrasoundNumber[] | null;
    readonly lens: (ArrusTagged & {
        readonly thickness: UltrasoundNumber;
        readonly speed_of_sound: UltrasoundNumber;
        readonly focus: UltrasoundNumber | null;
    }) | null;
    readonly matching_layer: (ArrusTagged & {
        readonly thickness: UltrasoundNumber;
        readonly speed_of_sound: UltrasoundNumber;
    }) | null;
    readonly voltage_range: readonly UltrasoundNumber[] | null;
    /** Derived geometry explicitly exported when the source exposes it; x/z in metres, angle in radians. */
    readonly element_pos_x?: readonly UltrasoundNumber[];
    readonly element_pos_z?: readonly UltrasoundNumber[];
    readonly element_angle?: readonly UltrasoundNumber[];
}
/** Native snapshot from the audited ARRUS ConstMetadata shape. This is a projection, not a live SDK instance or a complete class serializer. */
export interface ArrusProbe extends ArrusTagged {
    readonly model: ArrusProbeModel;
    readonly device_id: UltrasoundJson;
}
export interface ArrusMetadata {
    readonly context: ArrusTagged & {
        readonly device: ArrusTagged & {
            readonly probe: ArrusProbe | readonly ArrusProbe[];
            /** Nominal Hz; data_description.sampling_frequency is the output echo rate. */ readonly sampling_frequency: UltrasoundNumber;
            readonly data_sampling_frequency?: UltrasoundNumber;
            readonly device_id?: UltrasoundJson;
        };
        /** Requested sequence varies with the host pipeline; retained without guessing its concrete type. */ readonly sequence: UltrasoundJson;
        readonly raw_sequence: ArrusTxRxSequence;
        readonly medium: UltrasoundJson;
        readonly custom_data: UltrasoundJson;
        readonly constants: readonly UltrasoundJson[];
    };
    readonly data_description: ArrusTagged & {
        readonly sampling_frequency?: UltrasoundNumber;
        readonly custom?: UltrasoundJson;
        /** Source coordinate grid; axis units are not inferred. */ readonly spacing?: (ArrusTagged & {
            readonly coordinates: readonly (readonly UltrasoundNumber[])[];
        }) | null;
    };
    readonly input_shape: readonly number[];
    readonly is_iq_data: boolean;
    readonly dtype: string;
    readonly version: UltrasoundJson;
    readonly name: string | null;
}
export type UltrasoundDtype = "i16" | "u16" | "f32" | "f64" | "c64" | "c128";
export type UltrasoundAxis = "batch" | "transmit" | "channel" | "sample" | "iq" | "x" | "y" | "z" | (string & {});
export interface UltrasoundHeader {
    readonly protocol: "health-codec-ultrasound/1";
    readonly source: "arrus";
    readonly sourceVersion: string;
    /** Decimal counter local to this exporter. Gaps may include explicitly dropped frames; not an acquisition timestamp. */ readonly sequenceIndex: string;
    readonly droppedBefore: string;
    readonly kind: "rf" | "iq";
    readonly dtype: UltrasoundDtype;
    /** C-order dimensions. Complex dtypes store interleaved real,imaginary scalars; shape counts complex values. */ readonly shape: readonly number[];
    /** Explicit host labels for this exact output; no universal ARRUS axis order is assumed. Must include sample. */ readonly axes: readonly UltrasoundAxis[];
    /** Source labels only. Physical-element mapping, scale, timing and provenance must be supplied by the host when known. */
    readonly layout: "physical" | "logical" | "processed" | "unknown";
    readonly sampleRateHz?: number;
    readonly unit?: string;
    /** Optional host assertions; neither generated from wall time nor inferred from frame indices. */ readonly clock?: UltrasoundJson;
    readonly native: ArrusMetadata;
    /** Host extension fields survive the bridge. */ readonly [extension: string]: unknown;
}
export interface UltrasoundFrame {
    readonly header: UltrasoundHeader;
    /** Exact owned metadata UTF-8 and sample bytes, separate from the parsed projection. */ readonly raw: {
        readonly metadata: Uint8Array;
        readonly samples: Uint8Array;
    };
    /** C-order scalar strides (complex dtype stride counts complex values). */ readonly strides: readonly number[];
}
export interface UltrasoundLimits {
    /** Default 1 MiB, maximum 16 MiB. */ readonly maxMetadataBytes?: number;
    /** Default 64 MiB, maximum 1 GiB. No allocation from an unchecked length. */ readonly maxSampleBytes?: number;
    /** Default 100000 metadata values, maximum 1000000. */ readonly maxValues?: number;
    /** Default 32, maximum 64. */ readonly maxDepth?: number;
}
/** Cooperative owned input. A read returns 1..maximum owned bytes, or null only at EOF. close must unblock an outstanding read. */
export interface UltrasoundSource {
    read(maximum: number, signal: AbortSignal): Promise<Uint8Array | null>;
    close(): Promise<void>;
}
export interface UltrasoundConnection {
    readonly closed: boolean;
    /** Exactly one pending read. EOF yields null; partial frame EOF is an error. */
    read(signal?: AbortSignal): Promise<UltrasoundFrame | null>;
    close(): Promise<void>;
}
