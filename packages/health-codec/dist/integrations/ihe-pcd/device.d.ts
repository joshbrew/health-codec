import type { HealthOperationContext, HealthPayload } from "../../api/types.js";
import type { PcdReport, PcdConnection } from "./types.js";
export interface PcdReadRequest {
    readonly signal?: AbortSignal;
}
export interface PcdDefinition<Input, C extends PcdConnection = PcdConnection> {
    readonly id: "ihe-pcd";
    readonly transport: "native";
    readonly api: {
        readonly connection: () => C | undefined;
    };
    setup(input: Input, context: HealthOperationContext): Promise<{
        status: "ready";
        session: C;
    }>;
    disconnect(context: HealthOperationContext<C>): Promise<void>;
    /** One complete observation report,including every channel. EOF yields null. Select many metrics from this same report rather than consuming a frame for each getter. */
    getEvents(request: PcdReadRequest | undefined, context: HealthOperationContext<C>): Promise<HealthPayload<PcdReport | null, PcdReport | null>>;
    readonly streams: {
        readonly events: (request: PcdReadRequest | undefined, context: HealthOperationContext<C>) => AsyncIterable<HealthPayload<PcdReport, PcdReport>>;
    };
}
/** A clinical push feed has one ordered cursor. The common events handle reads a report once;selectPcdMetrics maps all desired metrics without hidden prefetch/fanout caches. */
export declare function pcdDevice<Input, C extends PcdConnection = PcdConnection>(options: {
    readonly connect: (input: Input, signal: AbortSignal) => Promise<C>;
}): PcdDefinition<Input, C>;
