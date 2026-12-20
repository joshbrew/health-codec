import { nirsGatewayDevice } from "../nirs/gateway.js";
import type { NirsitConfig } from "./lsl.js";
/** Existing browser worker/authenticated local gateway;LSL/runtime/vendor acquisition stays on the host. */
export declare function nirsitGatewayDevice<const C extends NirsitConfig>(config: C, options?: Parameters<typeof nirsGatewayDevice>[1]): import("../../api/pull.js").PullDeviceDefinition<import("../../api/bridges.js").BrowserGatewaySetup, {
    ready: Promise<{
        descriptors: import("../../bridges/types.js").BridgeDescriptor[];
        source: import("../../bridges/types.js").BridgeBatch['source'];
        operations: string[];
    }>;
    readonly closed: boolean;
    read(preset?: number): Promise<import("../../bridges/types.js").BridgeBatch | null>;
    readWithRaw(preset?: number): Promise<import("../../bridges/browser.js").BrowserGatewayRead | null>;
    clockCorrection(): Promise<import("../../bridges/types.js").BridgeClockCorrection>;
    clock(): Promise<number>;
    hasConsumers(): Promise<boolean>;
    push(batch: import("../../bridges/types.js").BridgeBatch): Promise<{
        samples: number;
    }>;
    insertMarker(value: number, preset?: number): Promise<{
        inserted: true;
    }>;
    close(): void;
}, import("../../bridges/types.js").BridgeBatch, {
    nirs: {
        read: (connection: {
            ready: Promise<{
                descriptors: import("../../bridges/types.js").BridgeDescriptor[];
                source: import("../../bridges/types.js").BridgeBatch['source'];
                operations: string[];
            }>;
            readonly closed: boolean;
            read(preset?: number): Promise<import("../../bridges/types.js").BridgeBatch | null>;
            readWithRaw(preset?: number): Promise<import("../../bridges/browser.js").BrowserGatewayRead | null>;
            clockCorrection(): Promise<import("../../bridges/types.js").BridgeClockCorrection>;
            clock(): Promise<number>;
            hasConsumers(): Promise<boolean>;
            push(batch: import("../../bridges/types.js").BridgeBatch): Promise<{
                samples: number;
            }>;
            insertMarker(value: number, preset?: number): Promise<{
                inserted: true;
            }>;
            close(): void;
        }) => Promise<import("../../bridges/types.js").BridgeBatch | null>;
        select: (batch: import("../../bridges/types.js").BridgeBatch, connection: {
            ready: Promise<{
                descriptors: import("../../bridges/types.js").BridgeDescriptor[];
                source: import("../../bridges/types.js").BridgeBatch['source'];
                operations: string[];
            }>;
            readonly closed: boolean;
            read(preset?: number): Promise<import("../../bridges/types.js").BridgeBatch | null>;
            readWithRaw(preset?: number): Promise<import("../../bridges/browser.js").BrowserGatewayRead | null>;
            clockCorrection(): Promise<import("../../bridges/types.js").BridgeClockCorrection>;
            clock(): Promise<number>;
            hasConsumers(): Promise<boolean>;
            push(batch: import("../../bridges/types.js").BridgeBatch): Promise<{
                samples: number;
            }>;
            insertMarker(value: number, preset?: number): Promise<{
                inserted: true;
            }>;
            close(): void;
        }) => import("../nirs/lsl.js").NirsReading<Readonly<import("./lsl.js").NirsitMappedConfig<C>>>;
    };
}>;
