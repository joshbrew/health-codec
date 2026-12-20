import { type SourceIdentity } from '../../../core/index.js';
import type { SignalBlock } from '../../../processing/index.js';
export type { WearCadenceInput, WearExerciseReceipt, WearRunningSession } from './running.js';
/** Foreground watch/phone RPC. The optional native package supplies this boundary. */
export interface WearBridge {
    nodes(options?: {
        signal?: AbortSignal;
    }): Promise<{
        nodes: {
            id: string;
            name: string;
            nearby: boolean;
        }[];
    }>;
    exchange(input: {
        nodeId: string;
        request: Record<string, unknown>;
        signal?: AbortSignal;
    }): Promise<unknown>;
}
/** Native Samsung Builder fields. Supplied only for BIA/MF-BIA or running sweat loss;never guessed from a user ID. */
export interface WearSamsungUserProfile {
    /** Samsung Builder range20..300 centimeters. */ readonly heightCm: number;
    /** Samsung Builder range2..500 kilograms. */ readonly weightKg: number;
    /** Integer0..200. Native SDK model eligibility is separate. */ readonly age: number;
    /** Native Samsung enum:0=female,1=male;not an inferred identity field. */ readonly gender: 0 | 1;
}
/** Known companion profiles;runtime discovery remains authoritative for the selected watch. */
export type WearStreamId = 'android.accelerometer' | 'android.linear-acceleration' | 'android.gyroscope' | 'android.magnetometer' | 'android.pressure' | 'android.heart-rate' | 'samsung.accelerometer' | 'samsung.heart-rate' | 'samsung.ppg' | 'samsung.ppg-on-demand' | 'samsung.ecg' | 'samsung.eda' | 'samsung.skin-temperature' | 'samsung.skin-temperature-on-demand' | 'samsung.spo2' | 'samsung.bia' | 'samsung.mf-bia' | 'samsung.sweat-loss';
export interface WearStartOptions {
    readonly nodeId: string;
    readonly source: SourceIdentity;
    readonly streams: readonly (WearStreamId | (string & {}))[];
    readonly androidPeriodUs?: number;
    readonly samsungUserProfile?: WearSamsungUserProfile;
    /** Cancels startup and closes the returned session when aborted. */ readonly signal?: AbortSignal;
}
export interface WearClientOptions {
    /** Per-call host deadline1..60000ms;default8000 covers native lookup+RPC bounds. */ readonly timeoutMs?: number;
    /** Independent stop deadline1..60000ms;default4000. */ readonly cleanupTimeoutMs?: number;
}
export type WearClock = 'android-elapsed-realtime-ns' | 'samsung-sdk-ms';
export interface WearCapability {
    id: string;
    provider: 'android' | 'samsung';
    mode: 'continuous' | 'on-demand' | 'exercise';
    permission: 'granted' | 'required';
    nominalRateHz: number | null;
    channels: {
        key: string;
        unit: string;
    }[];
}
export interface WearBatch {
    source: Readonly<SourceIdentity>;
    sessionId: string;
    stream: string;
    sequence: number;
    sampleSequence: number;
    droppedSamples: number;
    clockId: string;
    clock: WearClock;
    /** Exact SDK integers. Android nanoseconds are never rounded through JSON numbers. */
    timestamps: readonly bigint[];
    channels: {
        key: string;
        unit: string;
        values: Float64Array;
    }[];
    /** Missing/sparse fields stay NaN in values and 0 in this mask. No fabricated samples. */
    valid: readonly Uint8Array[];
    extras: readonly Record<string, unknown>[];
}
export interface WearStopReport {
    discardedQueuedSamples: number;
    unacknowledgedSamples: number;
}
/** Exact profile from the common decoder;STATUS is present only if the SDK supplied it. */
export interface WearSweatBatch extends WearBatch {
    stream: 'samsung.sweat-loss';
    channels: [{
        key: 'sweatLoss';
        unit: 'mL';
        values: Float64Array;
    }];
    extras: readonly (Record<string, unknown> & {
        STATUS?: number;
    })[];
}
export declare function decodeWearBatch(value: unknown, source: SourceIdentity, sessionId: string): WearBatch;
/** Opt in to a uniform-rate DSP block only after checking every original timestamp. */
export declare function wearBatchToSignalBlock(batch: WearBatch, options: {
    sequence: number;
    sampleRateHz: number;
    toleranceMs: number;
    channels: readonly string[];
    origin: bigint;
}): SignalBlock & {
    wear: {
        timestamps: readonly bigint[];
        origin: bigint;
        sampleSequence: number;
        droppedSamples: number;
        extras: readonly Record<string, unknown>[];
    };
};
export declare function createWearClient(bridge: WearBridge, options?: WearClientOptions): {
    devices({ signal }?: {
        signal?: AbortSignal;
    }): Promise<{
        id: string;
        name: string;
    }[]>;
    capabilities(nodeId: string, { signal }?: {
        signal?: AbortSignal;
    }): Promise<{
        armed: boolean;
        samsung: string;
        streams: WearCapability[];
    }>;
    start(options: WearStartOptions): Promise<{
        sessionId: `${string}-${string}-${string}-${string}-${string}`;
        readonly closed: boolean;
        stop: () => Promise<WearStopReport>;
        exercise: import("./running.js").WearRunningSession | undefined;
        read({ signal }?: {
            signal?: AbortSignal;
        }): Promise<WearBatch | null>;
    }>;
};
