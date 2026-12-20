import type { SnirfDeviceOptions, SnirfSelection } from "../../files/snirf.js";
/** Internal shared subject-scoped family route;not another recording format. */
export type ScopedSnirfOptions<Input> = SnirfDeviceOptions<Input> & {
    readonly expected: SnirfSelection["expected"];
};
export declare function scopedSnirfDevice<Input>(options: ScopedSnirfOptions<Input>): Readonly<{
    id: "snirf-file";
    transport: "file";
    api: Readonly<{
        connection: () => import("./types.js").SnirfRecording | undefined;
    }>;
    setup(input: Input, context: import("../../api/types.js").HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: import("./types.js").SnirfRecording;
    }>;
    disconnect(context: import("../../api/types.js").HealthOperationContext<import("./types.js").SnirfRecording>): Promise<void>;
    getNirs(request: import("./types.js").SnirfTimeRequest | undefined, context: import("../../api/types.js").HealthOperationContext<import("./types.js").SnirfRecording>): Promise<import("../../api/types.js").HealthPayload<import("./types.js").SnirfDataBlock, import("./types.js").SnirfDataBlock, import("../../api/types.js").HealthStandardProjection>>;
    streams: Readonly<{
        nirs: (request: import("./types.js").SnirfTimeRequest | undefined, context: import("../../api/types.js").HealthOperationContext<import("./types.js").SnirfRecording>) => AsyncGenerator<import("../../api/types.js").HealthPayload<import("./types.js").SnirfDataBlock, import("./types.js").SnirfDataBlock, import("../../api/types.js").HealthStandardProjection>, void, unknown>;
    }>;
}>;
