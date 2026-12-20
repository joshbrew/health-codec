import type { BridgeBatch, BridgeDescriptor, BridgeRead, GatewayOptions, BridgeClockCorrection } from './types.js';
import type { ProcessorOptions } from '../processing/index.js';
export interface GatewayProcessing {
    filters: ProcessorOptions;
    timing: Record<string, {
        channels: readonly string[];
        sampleRateHz: number;
        toleranceMs: number;
        originSeconds: number;
    }>;
}
export interface BrowserGatewayRead extends BridgeRead {
    /** Complete native batch when the stream allows paired reads. Otherwise the batch received through ordinary read. */
    readonly raw: BridgeBatch;
    /** Selected waveform channels after host or browser DSP, when available. */
    readonly processed?: BridgeBatch;
}
/** The worker owns WebSocket, binary parsing and optional DSP; UI receives transferable batches. */
export declare function createBrowserGatewaySession(options: GatewayOptions & {
    streamId: string;
    processing?: GatewayProcessing;
    workerUrl?: URL;
}): {
    ready: Promise<{
        descriptors: BridgeDescriptor[];
        source: BridgeBatch['source'];
        operations: string[];
    }>;
    readonly closed: boolean;
    read(preset?: number): Promise<BridgeBatch | null>;
    /** Pull once and return both views of the same batch. Shares the cursor and filter state with read(). */
    readWithRaw(preset?: number): Promise<BrowserGatewayRead | null>;
    clockCorrection(): Promise<BridgeClockCorrection>;
    clock(): Promise<number>;
    hasConsumers(): Promise<boolean>;
    push(batch: BridgeBatch): Promise<{
        samples: number;
    }>;
    insertMarker(value: number, preset?: number): Promise<{
        inserted: true;
    }>;
    close(): void;
};
