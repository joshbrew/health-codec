import { createBrowserGatewaySession } from "../../bridges/browser.js";
import type { NirsConfig, NirsDeviceOptions } from "./lsl.js";
import type { BrowserGatewaySetup } from "../../api/bridges.js";
/** Browser worker hosts the existing authenticated local gateway. Native liblsl/vendor software stays on the gateway host; no browser UDP/LSL claim is made. */
export declare function nirsGatewayDevice<const Config extends NirsConfig>(config: Config, options?: Omit<NirsDeviceOptions<BrowserGatewaySetup, ReturnType<typeof createBrowserGatewaySession>>, "connect">): import("../../api/pull.js").PullDeviceDefinition<BrowserGatewaySetup, {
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
        }) => import("./lsl.js").NirsReading<Config>;
    };
}>;
