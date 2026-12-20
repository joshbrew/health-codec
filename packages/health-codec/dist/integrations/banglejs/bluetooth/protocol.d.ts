import { type SourceIdentity } from '../../../core/index.js';
import { type SignalBlock } from '../../../processing/block.js';
export declare const bangleUuids: Readonly<{
    service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
    receive: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
    transmit: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
}>;
declare const definitions: {
    readonly ppg: {
        readonly id: 1;
        readonly event: 'HRM-raw';
        readonly fields: readonly ['raw', 'filt', 'bpm', 'confidence'];
        readonly units: readonly ['count', 'count', 'bpm', '%'];
    };
    readonly accelerometer: {
        readonly id: 2;
        readonly event: 'accel';
        readonly fields: readonly ['x', 'y', 'z'];
        readonly units: readonly ['g', 'g', 'g'];
    };
    readonly magnetometer: {
        readonly id: 3;
        readonly event: 'mag';
        readonly fields: readonly ['x', 'y', 'z', 'dx', 'dy', 'dz', 'heading'];
        readonly units: readonly ['device-unit', 'device-unit', 'device-unit', 'device-unit', 'device-unit', 'device-unit', 'deg'];
    };
    readonly pressure: {
        readonly id: 4;
        readonly event: 'pressure';
        readonly fields: readonly ['temperature', 'pressure', 'altitude'];
        readonly units: readonly ['degC', 'hPa', 'm'];
    };
    readonly heartRate: {
        readonly id: 5;
        readonly event: 'HRM';
        readonly fields: readonly ['bpm', 'confidence'];
        readonly units: readonly ['bpm', '%'];
    };
};
export type BangleStream = keyof typeof definitions;
export declare const bangleStreams: Readonly<{
    readonly ppg: {
        readonly id: 1;
        readonly event: 'HRM-raw';
        readonly fields: readonly ['raw', 'filt', 'bpm', 'confidence'];
        readonly units: readonly ['count', 'count', 'bpm', '%'];
    };
    readonly accelerometer: {
        readonly id: 2;
        readonly event: 'accel';
        readonly fields: readonly ['x', 'y', 'z'];
        readonly units: readonly ['g', 'g', 'g'];
    };
    readonly magnetometer: {
        readonly id: 3;
        readonly event: 'mag';
        readonly fields: readonly ['x', 'y', 'z', 'dx', 'dy', 'dz', 'heading'];
        readonly units: readonly ['device-unit', 'device-unit', 'device-unit', 'device-unit', 'device-unit', 'device-unit', 'deg'];
    };
    readonly pressure: {
        readonly id: 4;
        readonly event: 'pressure';
        readonly fields: readonly ['temperature', 'pressure', 'altitude'];
        readonly units: readonly ['degC', 'hPa', 'm'];
    };
    readonly heartRate: {
        readonly id: 5;
        readonly event: 'HRM';
        readonly fields: readonly ['bpm', 'confidence'];
        readonly units: readonly ['bpm', '%'];
    };
}>;
export declare function bangleStreamMask(streams: readonly BangleStream[]): number;
export declare function bangleStreamsFromMask(mask: number): readonly BangleStream[];
export interface BangleFrame {
    type: 1 | 2 | 3;
    session: number;
    id: number;
    streamId: number;
    count: number;
    payload: Uint8Array;
}
export interface BangleBatch {
    source: Readonly<SourceIdentity>;
    stream: BangleStream;
    /** Watch-wide transmitted batch number, not an inferred BLE packet counter. */
    sequence: number;
    sampleSequence: number;
    timestampsMs: Float64Array;
    clockId: string;
    receivedTimeMs: number;
    invalidValues: number;
    channels: readonly {
        key: string;
        unit: string;
        values: Float64Array;
    }[];
}
/** A validated batch for one native event. Channel names/units come from the companion protocol; timestamps remain callback-relative watch milliseconds. */
export type BangleBatchFor<Stream extends BangleStream> = Omit<BangleBatch, 'stream' | 'channels'> & {
    stream: Stream;
    channels: readonly {
        key: typeof bangleStreams[Stream]['fields'][number];
        unit: typeof bangleStreams[Stream]['units'][number];
        values: Float64Array;
    }[];
};
export interface BangleSignalBlock extends SignalBlock {
    bangle: {
        sampleSequence: number;
        watchBatchSequence: number;
        timestampsMs: Float64Array;
        receivedTimeMs: number;
        timing: 'caller-rate-within-tolerance';
        toleranceMs: number;
    };
}
export declare function bangleCrc16(bytes: Uint8Array): number;
export declare function decodeBangleFrame(bytes: Uint8Array): BangleFrame;
/** NUS is a byte stream: notifications can split or combine arbitrary frame boundaries. */
export declare class BangleFrameDecoder {
    private maxDiscardedBytes;
    private buffer;
    private used;
    private discarded;
    constructor(maxDiscardedBytes?: number);
    reset(): void;
    push(bytes: Uint8Array, emit: (frame: BangleFrame) => void): void;
}
/** Commands are inert JS comments if the companion is absent; no program source/eval is sent. */
export declare function encodeBangleCommand(command: {
    op: 'hello' | 'start' | 'stop' | 'ping' | 'ack';
    session: number;
    id: number;
    mask?: number;
}): Uint8Array;
export declare function decodeBangleControl(frame: BangleFrame): {
    op?: string;
    code: number;
    [key: string]: unknown;
};
export declare function decodeBangleBatch(frame: BangleFrame, source: SourceIdentity, clockId: string, receivedTimeMs: number): BangleBatch;
/** Explicit timing check, no interpolation. Select only waveform channels; BPM/confidence stay events. */
export declare function bangleBatchToSignalBlock(batch: BangleBatch, options: {
    sequence: number;
    sampleRateHz: number;
    toleranceMs: number;
    channels: readonly string[];
}): BangleSignalBlock;
export {};
