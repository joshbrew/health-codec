import type { BinaryFileSource } from "../../../files/binary.js";
import type { OwnedFileInput } from "../../../files/owned-input.js";
import type { SourceIdentity } from "../../../core/index.js";
export type NeuroelectricsNedfInput = Uint8Array | Blob | BinaryFileSource;
export interface NeuroelectricsNedfHeader {
    readonly format: "neuroelectrics-nedf";
    readonly version: "1.2" | "1.4";
    /** Exact decoded XML prefix,including unknown elements/attributes and original whitespace;original padded bytes are available through headerBytes(). */ readonly xml: string;
    /** All ordered decoded leaf declarations,with root-relative paths. Unknown/duplicate unknown fields are retained. */ readonly fields: readonly {
        readonly path: string;
        readonly value: string;
    }[];
    readonly eegChannels: readonly {
        readonly channelIndex: number;
        readonly label: string;
    }[];
    readonly sampleRateHz: 500;
    readonly sampleCount: number;
    readonly hasAccelerometer: boolean;
    readonly hasStimulation: boolean;
    /** Original decimal header claim,never converted into a fabricated per-sample UTC array;null if absent. */ readonly startTimestampMs: bigint | null;
    readonly deviceClass?: string;
    readonly deviceId?: string;
    readonly softwareVersion?: string;
    readonly firmwareVersion?: string;
    readonly communicationType?: string;
    readonly stepName?: string;
    /** Native declarations,not encoded-word calibration,measured loss or applied processing. */ readonly eegUnit?: string;
    readonly packetLoss?: string;
    readonly recordingDuration?: string;
    readonly filters: {
        readonly line?: string;
        readonly fir?: string;
        readonly eogCorrection?: string;
        readonly reference?: string;
    };
    /** Original nonempty trigger descriptions;raw marker codes are never translated automatically. */ readonly triggerLabels: readonly {
        readonly code: number;
        readonly label: string;
    }[];
    /** Exact size implied by the admitted header and selected framing. Truncation/trailing bytes fail readiness. */ readonly expectedFileBytes: number;
}
export interface NeuroelectricsNedfOptions {
    /** Default256MiB,max8GiB;Blob/custom sources are read in bounded ranges. */ readonly maxFileBytes?: number;
    /** Default1million,max1billion EEG records. */ readonly maxSamples?: number;
    /** Default64MiB,max256MiB for a memory source's entire retained backing buffer before snapshotting. */ readonly maxMemoryBytes?: number;
    /** Default8MiB,max64MiB;raw block+decoded word arrays checked together,source read backing allocations checked separately. */ readonly maxBlockBytes?: number;
    /** Default1000,max65535,multiple5. Last block can contain1..4remaining samples. */ readonly batchSamples?: number;
    readonly signal?: AbortSignal;
}
export interface NeuroelectricsNedfBlock {
    /** Position in the original500Hz EEG sample-index clock. */ readonly firstSample: number;
    readonly sampleCount: number;
    /** Owned original complete binary groups for this block,including motion/stimulation/marker words. */ readonly bytes: Uint8Array;
    readonly eeg: readonly {
        readonly channelIndex: number;
        readonly label: string;
        readonly values: Int32Array;
    }[];
    /** Original four-byte big-endian bit patterns,interpreted unsigned as in the pinned vendor readers. Zero remains in raw. */ readonly markers: Uint32Array;
    readonly accelerometer?: {
        /** Position in the EEG sample-index clock,one native signed16 triplet per5EEG samples;no duplication/interpolation. */ readonly firstEegSample: number;
        readonly stride: 5;
        readonly sampleCount: number;
        readonly sampleRateHz: 100;
        readonly channels: readonly {
            readonly channelIndex: number;
            readonly values: Int16Array;
        }[];
    };
    readonly stimulation?: {
        /** Stimulation-record index at1000Hz,twice the EEG index;two signed24 records per EEG sample,no device control or inferred current unit. */ readonly firstSample: number;
        readonly sampleCount: number;
        readonly sampleRateHz: 1000;
        readonly channels: readonly {
            readonly channelIndex: number;
            readonly label: string;
            readonly values: Int32Array;
        }[];
    };
}
export interface NeuroelectricsNedfFile {
    readonly header: Readonly<NeuroelectricsNedfHeader>;
    /** Owned exact10240-byte source header/padding copy on demand;does not expose parser storage. */ headerBytes(): Uint8Array;
    /** Independent finite replay from sample0. No prefetch. Parser does not close a caller-owned low-level source. */ blocks(options?: {
        readonly signal?: AbortSignal;
    }): AsyncGenerator<NeuroelectricsNedfBlock>;
}
export interface NeuroelectricsNedfReading {
    readonly source: Readonly<SourceIdentity>;
    readonly header: Readonly<NeuroelectricsNedfHeader>;
    readonly block: NeuroelectricsNedfBlock | null;
    readonly clockId: string;
    readonly clock: "recording-sample-index-header-start-not-expanded";
    readonly done: boolean;
}
export interface NeuroelectricsNedfConnection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): Readonly<NeuroelectricsNedfHeader>;
    headerBytes(): Uint8Array;
    read(): Promise<NeuroelectricsNedfReading>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export interface NeuroelectricsNedfCalibration {
    readonly unit: string;
    /** Explicit host-owned physical = originalCount*scale+offset;not inferred from model/header units. */ readonly scale: number;
    readonly offset: number;
}
export interface NeuroelectricsNedfDeviceOptions<Input, Motion extends boolean = false> {
    readonly source: SourceIdentity;
    readonly open: (input: Input, signal: AbortSignal) => OwnedFileInput | Promise<OwnedFileInput>;
    readonly parser?: Omit<NeuroelectricsNedfOptions, "signal">;
    /** Optional exact host layout pins;the file header itself supplies positional labels. */ readonly expected?: {
        readonly version?: "1.2" | "1.4";
        readonly eegLabels?: readonly string[];
        readonly hasAccelerometer?: boolean;
        readonly hasStimulation?: boolean;
    };
    /** Explicit common motion capability;requires motion in the source. Raw motion always remains available. */ readonly accelerometer?: Motion;
    /** Presence adds a separate Float64 physical projection beside original ADC values. */ readonly calibration?: NeuroelectricsNedfCalibration;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
}
export interface NeuroelectricsNedfEeg {
    readonly source: Readonly<SourceIdentity>;
    readonly unit: "adc-count";
    readonly firstSample: number;
    readonly sampleCount: number;
    readonly sampleRateHz: 500;
    readonly clockId: string;
    readonly channels: NeuroelectricsNedfBlock["eeg"];
    readonly physical?: {
        readonly unit: string;
        readonly calibration: NeuroelectricsNedfCalibration;
        readonly channels: readonly {
            readonly channelIndex: number;
            readonly label: string;
            readonly values: Float64Array;
        }[];
    };
    readonly done: boolean;
}
export interface NeuroelectricsNedfMotion {
    readonly source: Readonly<SourceIdentity>;
    readonly unit: "device-native-count";
    readonly firstEegSample: number;
    readonly stride: 5;
    readonly sampleRateHz: 100;
    /** Original positional axes0,1,2;no assumed orientation or physical unit. */ readonly channels: NonNullable<NeuroelectricsNedfBlock["accelerometer"]>["channels"];
    readonly clockId: string;
    readonly done: boolean;
}
