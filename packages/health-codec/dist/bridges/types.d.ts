import type { SourceIdentity } from '../core/index.js';
import type { ProcessedBlock } from '../processing/index.js';
export type BridgeValues = Float32Array | Float64Array | Int8Array | Int16Array | Int32Array | BigInt64Array | readonly string[];
export interface BridgeChannel {
    key: string;
    unit: string;
    label?: string;
    values: BridgeValues;
}
export interface BridgeBatch {
    source: SourceIdentity;
    streamId: string;
    sequence: number;
    sampleRateHz: number;
    /** Original seconds, never replaced by receipt times, dejittered or corrected implicitly. */
    timestamps: Float64Array;
    clockId: string;
    channels: readonly BridgeChannel[];
    /** Queue occupancy is observable; liblsl/BrainFlow do not expose exact overwritten sample counts. */
    native: {
        bufferedSamples: number;
        capacitySamples: number;
        atCapacity: boolean;
        droppedSamples: null;
    };
    processing?: ProcessedBlock['processing'];
}
/** A checked native double64 publisher batch;no float32 narrowing. Same canonical BridgeBatch/wire shape. */
export type LslDouble64Batch = Omit<BridgeBatch, 'channels'> & {
    channels: readonly (Omit<BridgeChannel, 'values'> & {
        values: Float64Array;
    })[];
};
/** A checked float32 publisher batch. Shape/wire remain BridgeBatch; native rows have precise Float32Array hints. */
export type LslFloat32Batch = Omit<BridgeBatch, 'channels'> & {
    channels: readonly (Omit<BridgeChannel, 'values'> & {
        values: Float32Array;
    })[];
};
export type LslStringBatch = Omit<BridgeBatch, 'channels'> & {
    channels: readonly (Omit<BridgeChannel, 'values'> & {
        values: readonly string[];
    })[];
};
/** Original signed32 LSL words; no float32 conversion of marker codes. */
export type LslInt32Batch = Omit<BridgeBatch, 'channels'> & {
    channels: readonly (Omit<BridgeChannel, 'values'> & {
        values: Int32Array;
    })[];
};
export interface BridgeDescriptor {
    id: string;
    kind: 'lsl' | 'brainflow';
    name: string;
    sampleRateHz: number;
    clockId: string;
    channels: readonly {
        key: string;
        unit: string;
        label?: string;
    }[];
    metadata: Record<string, unknown>;
}
/** BrainFlow's BoardController ABI returns double rows for every preset, including electrical, motion, marker and timestamp rows. */
export type BrainFlowBatch = Omit<BridgeBatch, 'channels' | 'streamId'> & {
    streamId: `brainflow:${0 | 1 | 2}`;
    channels: readonly (Omit<BridgeChannel, 'values' | 'key'> & {
        key: `row:${number}`;
        values: Float64Array;
    })[];
};
/** Native BoardController preset descriptor. Indices address raw double rows, not positions in a metric projection.
 * Row lists vary by board/preset/library; absence means not declared. Unknown firmware fields remain accessible without inventing a scale.
 */
export interface BrainFlowBoardDescription {
    readonly name: string;
    readonly num_rows: number;
    readonly sampling_rate: number;
    readonly timestamp_channel: number;
    readonly package_num_channel?: number;
    readonly marker_channel?: number;
    readonly battery_channel?: number;
    /** Comma-separated vendor electrode names in the corresponding native EEG row order. */
    readonly eeg_names?: string;
    readonly eeg_channels?: readonly number[];
    readonly exg_channels?: readonly number[];
    readonly emg_channels?: readonly number[];
    readonly ecg_channels?: readonly number[];
    readonly eog_channels?: readonly number[];
    readonly ppg_channels?: readonly number[];
    readonly eda_channels?: readonly number[];
    /** SDK-native optical rows (for example Athena). No wavelength,active-emitter,PPG or hemoglobin interpretation is implied. */
    readonly optical_channels?: readonly number[];
    readonly accel_channels?: readonly number[];
    readonly gyro_channels?: readonly number[];
    readonly magnetometer_channels?: readonly number[];
    readonly rotation_channels?: readonly number[];
    readonly temperature_channels?: readonly number[];
    readonly resistance_channels?: readonly number[];
    readonly analog_channels?: readonly number[];
    readonly other_channels?: readonly number[];
    readonly [nativeField: string]: unknown;
}
export type BrainFlowDescriptor = Omit<BridgeDescriptor, 'id' | 'kind' | 'channels' | 'metadata'> & {
    id: `brainflow:${0 | 1 | 2}`;
    kind: 'brainflow';
    channels: readonly {
        key: `row:${number}`;
        unit: string;
        label?: string;
    }[];
    metadata: {
        boardId: number;
        metadataBoard: number;
        preset: 0 | 1 | 2;
        timestampRow: number;
        libraryVersion: string;
        description: BrainFlowBoardDescription;
        /** SDK5.22+ session readback can differ from the static descriptor;integer nominal Hz,not an exact sampling-clock measurement. */
        samplingRate?: {
            source: 'native-session-integer';
            reportedHz: number;
            descriptorHz: number;
        };
    };
};
export type LslDescriptor = Omit<BridgeDescriptor, 'kind' | 'metadata'> & {
    kind: 'lsl';
    metadata: {
        uid: string;
        sourceId: string;
        type: string;
        format: 'float32' | 'double64' | 'string' | 'int8' | 'int16' | 'int32' | 'int64';
        libraryVersion: number;
        xml?: string;
    };
};
export interface BridgeRead<Batch extends BridgeBatch = BridgeBatch> {
    readonly raw: Batch;
    readonly processed?: Batch;
}
export interface BridgeMessage {
    id: number;
    op?: string;
    result?: unknown;
    error?: {
        message: string;
        code?: string;
    };
    batch?: BridgeBatch;
    hasProcessed?: true;
    [key: string]: unknown;
}
export interface GatewayOptions {
    url: string;
    token: string;
    timeoutMs?: number;
}
/** Native LSL source-to-receiving-host clock evidence in seconds. This is not a UTC mapping and never rewrites sample timestamps. */
export interface BridgeClockCorrection {
    offsetSeconds: number;
    remoteTimeSeconds: number;
    uncertaintySeconds: number;
    localTimeSeconds: number;
    sourceClockId: string;
    localClockId: string;
}
