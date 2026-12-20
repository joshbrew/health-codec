import type { BangleBatch, BangleBatchFor, BangleOptions, BangleConnection, BangleStream } from './bluetooth/index.js';
import type { LocalBufferOptions } from '../../api/local.js';
export type BangleSetupOptions = Omit<BangleOptions, 'onBatch' | 'onError' | 'onDisconnect' | 'signal'> & {
    readonly signal?: AbortSignal;
};
/** Foreground Bangle companion with all five native streams. setup connects/handshakes; each common read/stream starts only its selected event.
 * PPG includes raw/filt counts and vendor bpm/confidence; no inferred HRV or physical-voltage scale.
 * Reads return one full native batch; streams hold companion credit until the consumer advances.
 * Native ping, capabilities and controls remain on api.connection(); lastStopResult preserves discardedSamples.
 * @see ../../../docs/wearables/BANGLE.md
 */
export declare function bangleDevice(bounds?: LocalBufferOptions): import("../../api/callback.js").CallbackDeviceDefinition<BangleSetupOptions, Readonly<{
    source: Readonly<import("../../core/source.js").SourceIdentity>;
    capabilities: import("./bluetooth/client.js").BangleCapabilities;
    deviceName: string | undefined;
    readonly closed: boolean;
    readonly activeStreams: readonly ("accelerometer" | "heartRate" | "magnetometer" | "ppg" | "pressure")[];
    readonly pendingBatches: 0 | 1;
    start(streams: readonly BangleStream[]): Promise<readonly ("accelerometer" | "heartRate" | "magnetometer" | "ppg" | "pressure")[]>;
    stop(): Promise<{
        discardedSamples: number;
    }>;
    ping: () => Promise<{
        [key: string]: unknown;
        op?: string;
        code: number;
    }>;
    close(): Promise<void>;
}>, BangleBatch, {
    ppg: {
        select: (batch: BangleBatch) => BangleBatchFor<"ppg"> | undefined;
        start: (connection: BangleConnection) => Promise<readonly ("accelerometer" | "heartRate" | "magnetometer" | "ppg" | "pressure")[]>;
        stop: (connection: BangleConnection) => Promise<{
            discardedSamples: number;
        }>;
    };
    heartRate: {
        select: (batch: BangleBatch) => BangleBatchFor<"heartRate"> | undefined;
        start: (connection: BangleConnection) => Promise<readonly ("accelerometer" | "heartRate" | "magnetometer" | "ppg" | "pressure")[]>;
        stop: (connection: BangleConnection) => Promise<{
            discardedSamples: number;
        }>;
    };
    accelerometer: {
        select: (batch: BangleBatch) => BangleBatchFor<"accelerometer"> | undefined;
        start: (connection: BangleConnection) => Promise<readonly ("accelerometer" | "heartRate" | "magnetometer" | "ppg" | "pressure")[]>;
        stop: (connection: BangleConnection) => Promise<{
            discardedSamples: number;
        }>;
    };
    magnetometer: {
        select: (batch: BangleBatch) => BangleBatchFor<"magnetometer"> | undefined;
        start: (connection: BangleConnection) => Promise<readonly ("accelerometer" | "heartRate" | "magnetometer" | "ppg" | "pressure")[]>;
        stop: (connection: BangleConnection) => Promise<{
            discardedSamples: number;
        }>;
    };
    pressure: {
        select: (batch: BangleBatch) => BangleBatchFor<"pressure"> | undefined;
        start: (connection: BangleConnection) => Promise<readonly ("accelerometer" | "heartRate" | "magnetometer" | "ppg" | "pressure")[]>;
        stop: (connection: BangleConnection) => Promise<{
            discardedSamples: number;
        }>;
    };
}>;
