import type { HealthOperationContext } from "../../api/types.js";
import type { UltrasoundConnection } from "./types.js";
/** One RF/IQ output per handle. getImaging reads a whole next frame; select channels from that same frame rather than draining the cursor once per metric. */
export declare function arrusDevice<Input, C extends UltrasoundConnection = UltrasoundConnection>(options: {
    readonly connect: (input: Input, signal: AbortSignal) => Promise<C>;
}): Readonly<{
    id: "arrus";
    transport: "native";
    api: Readonly<{
        connection: () => C | undefined;
    }>;
    setup(input: Input, context: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: C;
    }>;
    disconnect(context: HealthOperationContext<C>): Promise<void>;
    getImaging(request: {
        readonly signal?: AbortSignal;
    } | undefined, context: HealthOperationContext<C>): Promise<import("../../api/types.js").HealthPayload<import("./types.js").UltrasoundFrame | null, import("./types.js").UltrasoundFrame | null, import("../../api/types.js").HealthStandardProjection>>;
    streams: Readonly<{
        imaging(request: {
            readonly signal?: AbortSignal;
        } | undefined, context: HealthOperationContext<C>): AsyncGenerator<import("../../api/types.js").HealthPayload<import("./types.js").UltrasoundFrame, import("./types.js").UltrasoundFrame, import("../../api/types.js").HealthStandardProjection>, void, unknown>;
    }>;
}>;
