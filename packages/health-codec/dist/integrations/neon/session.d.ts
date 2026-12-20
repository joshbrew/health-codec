import { type SourceIdentity } from '../../core/index.js';
import { NeonError, type NeonReading, type NeonSensorName, type NeonConnectedSensor, type NeonStreamPort } from './models.js';
import { type NeonClientOptions, type NeonClient } from './http.js';
export interface NeonBatch<K extends NeonSensorName = NeonSensorName> {
    readonly sensor: K;
    readonly source: Readonly<SourceIdentity>;
    readonly sequence: number;
    readonly readings: readonly NeonReading<K>[];
    readonly retainedBytes: number;
}
export interface NeonStopReport {
    readonly forced: boolean;
    readonly portClosed: boolean; /** This closes only the owned stream, not a global device recording. */
    readonly recordingMayContinue: true;
}
export interface NeonSessionOptions extends NeonClientOptions {
    readonly source: SourceIdentity;
    readonly signal?: AbortSignal;
    readonly openStream: (sensor: NeonConnectedSensor, signal: AbortSignal) => NeonStreamPort | Promise<NeonStreamPort>;
    readonly onBatch: (batch: NeonBatch) => void | Promise<void>;
    readonly onError: (error: NeonError) => void;
    readonly connectionType?: 'DIRECT' | 'WEBSOCKET';
    readonly batchPackets?: number;
    readonly maxBatchBytes?: number;
    readonly streamTimeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Explicit NTP era0 (1900–2036) default; use1 after rollover. Receipt time is never used to guess the era. */ readonly ntpEra?: number;
    readonly maxClockAgeMs?: number;
}
export interface NeonConnection {
    readonly source: Readonly<SourceIdentity>;
    readonly client: NeonClient;
    readonly closed: boolean;
    start(sensor: NeonSensorName): Promise<void>;
    stop(): Promise<NeonStopReport>;
    close(): Promise<void>;
}
/** One active sensor stream; lazy start and stop preserve a small predictable workflow without idle acquisitions. */
export declare function connectNeon(options: NeonSessionOptions): Promise<NeonConnection>;
