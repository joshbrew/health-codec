import { createBrowserGatewaySession } from '../bridges/browser.js';
import type { BrowserGatewayRead } from '../bridges/browser.js';
import type { BridgeBatch } from '../bridges/types.js';
import type { HealthMetric } from './types.js';
export type BrowserGatewaySetup = Parameters<typeof createBrowserGatewaySession>[0] & {
    readonly signal?: AbortSignal;
};
export interface BridgePollOptions {
    readonly emptyPollMs?: number;
    readonly maxEmptyPollMs?: number;
}
export interface GatewayDeviceOptions extends BridgePollOptions {
    /** With browser DSP, keep the incoming gateway batch in raw and expose filtered channels in data. */
    readonly preserveRaw?: boolean;
}
/** Browser worker owns socket/decoding/DSP. Metric labels are explicit host declarations; gateway source configuration and token authorize actual access.
 * Select one configured source; no SDK path, arbitrary source routing, discovery, implicit timestamp mapping or background keepalive is accepted.
 * Each common read pulls one native batch; setup opens the session. Normal consumer return leaves native acquisition to its configured idle lease/disconnect.
 */
export declare function gatewayDevice<const Metrics extends readonly HealthMetric[]>(metrics: Metrics, options?: GatewayDeviceOptions): import("./pull.js").PullDeviceDefinition<BrowserGatewaySetup, {
    ready: Promise<{
        descriptors: import("../bridges/types.js").BridgeDescriptor[];
        source: BridgeBatch['source'];
        operations: string[];
    }>;
    readonly closed: boolean;
    read(preset?: number): Promise<BridgeBatch | null>;
    readWithRaw(preset?: number): Promise<BrowserGatewayRead | null>;
    clockCorrection(): Promise<import("../bridges/types.js").BridgeClockCorrection>;
    clock(): Promise<number>;
    hasConsumers(): Promise<boolean>;
    push(batch: BridgeBatch): Promise<{
        samples: number;
    }>;
    insertMarker(value: number, preset?: number): Promise<{
        inserted: true;
    }>;
    close(): void;
}, BrowserGatewayRead, Record<Metrics[number], {
    read(connection: {
        ready: Promise<{
            descriptors: import("../bridges/types.js").BridgeDescriptor[];
            source: BridgeBatch['source'];
            operations: string[];
        }>;
        readonly closed: boolean;
        read(preset?: number): Promise<BridgeBatch | null>;
        readWithRaw(preset?: number): Promise<BrowserGatewayRead | null>;
        clockCorrection(): Promise<import("../bridges/types.js").BridgeClockCorrection>;
        clock(): Promise<number>;
        hasConsumers(): Promise<boolean>;
        push(batch: BridgeBatch): Promise<{
            samples: number;
        }>;
        insertMarker(value: number, preset?: number): Promise<{
            inserted: true;
        }>;
        close(): void;
    }): Promise<BrowserGatewayRead | null>;
    select: (batch: BrowserGatewayRead) => BridgeBatch;
    raw: (batch: BrowserGatewayRead) => BridgeBatch;
}>>;
