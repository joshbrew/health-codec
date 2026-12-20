import type { BridgeBatch, BridgeRead, GatewayOptions } from './types.js';
/** Can run in a dedicated worker. Paired reads consume at most two bounded responses. */
export declare class GatewayConnection {
    readonly ready: Promise<any>;
    private socket;
    private pending?;
    private nextId;
    private stopped;
    private timeoutMs;
    constructor(options: GatewayOptions, action: 'list' | 'open', streamId?: string);
    get closed(): boolean;
    request(op: string, payload?: Record<string, unknown>): Promise<any>;
    read(preset?: number): Promise<BridgeBatch | null>;
    /** Request host-side paired batches. The stream must allow readWithRaw. */
    readWithRaw(preset?: number): Promise<BridgeRead | null>;
    close(error?: Error): void;
}
export declare function listGatewayStreams(options: GatewayOptions): Promise<{
    id: string;
    name: string;
    operations: readonly string[];
}[]>;
