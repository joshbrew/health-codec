import type { HealthOperationContext } from "../../api/types.js";
import type { SnirfRecording, SnirfTimeRequest } from "./types.js";
export interface SnirfDeviceOptions<Input, Connection extends SnirfRecording = SnirfRecording> {
    /** Fresh owned recording; cancellation must dispose an initializing backend too. */
    readonly open: (input: Input, signal: AbortSignal) => Promise<Connection>;
    /** Exact paths e.g. /nirs1 and /nirs1/data2. Required when selection would be ambiguous. */
    readonly subject?: string;
    readonly series?: string;
    /** Default 1,024 rows. Native read/byte limits can impose a lower ceiling. */
    readonly batchRows?: number;
    readonly timeEncoding?: SnirfTimeRequest["timeEncoding"];
}
/** Finite, replayable file workflow: getter reads one bounded block; stream ends at EOF without polling.
 * Native manifest, auxiliary/event/extension reads remain on .api.connection(). */
export declare function snirfDevice<Input, Connection extends SnirfRecording = SnirfRecording>(options: SnirfDeviceOptions<Input, Connection>): Readonly<{
    id: "snirf-file";
    transport: "file";
    api: Readonly<{
        connection: () => Connection | undefined;
    }>;
    setup(input: Input, context: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: Connection;
    }>;
    disconnect(context: HealthOperationContext<Connection>): Promise<void>;
    getNirs(request: SnirfTimeRequest | undefined, context: HealthOperationContext<Connection>): Promise<import("../../api/types.js").HealthPayload<import("./types.js").SnirfDataBlock, import("./types.js").SnirfDataBlock, import("../../api/types.js").HealthStandardProjection>>;
    streams: Readonly<{
        nirs: (request: SnirfTimeRequest | undefined, context: HealthOperationContext<Connection>) => AsyncGenerator<import("../../api/types.js").HealthPayload<import("./types.js").SnirfDataBlock, import("./types.js").SnirfDataBlock, import("../../api/types.js").HealthStandardProjection>, void, unknown>;
    }>;
}>;
