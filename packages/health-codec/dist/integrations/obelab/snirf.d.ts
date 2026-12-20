import type { SnirfDeviceOptions, SnirfSelection } from "../../files/snirf.js";
export type NirsitSnirfOptions<Input> = SnirfDeviceOptions<Input> & {
    /** Required host-pinned native SubjectID and optional exact observed metadata tags. */
    readonly expected: SnirfSelection["expected"];
};
/** Host-attested OBELAB recordings through the canonical SNIRF1.0/1.1 reader.
 * Requires exact native owner metadata,not a guessed vendor-specific file schema. getNirs/finite stream retain original matrices/clocks.
 * .api.connection() exposes scoped full native aux/stim/probe/measurement/extension reads,including all series belonging to that subject.
 */
export declare function nirsitSnirfDevice<Input>(options: NirsitSnirfOptions<Input>): Readonly<{
    id: "snirf-file";
    transport: "file";
    api: Readonly<{
        connection: () => import("../snirf/types.js").SnirfRecording | undefined;
    }>;
    setup(input: Input, context: import("../../api/types.js").HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: import("../snirf/types.js").SnirfRecording;
    }>;
    disconnect(context: import("../../api/types.js").HealthOperationContext<import("../snirf/types.js").SnirfRecording>): Promise<void>;
    getNirs(request: import("../snirf/types.js").SnirfTimeRequest | undefined, context: import("../../api/types.js").HealthOperationContext<import("../snirf/types.js").SnirfRecording>): Promise<import("../../api/types.js").HealthPayload<import("../snirf/types.js").SnirfDataBlock, import("../snirf/types.js").SnirfDataBlock, import("../../api/types.js").HealthStandardProjection>>;
    streams: Readonly<{
        nirs: (request: import("../snirf/types.js").SnirfTimeRequest | undefined, context: import("../../api/types.js").HealthOperationContext<import("../snirf/types.js").SnirfRecording>) => AsyncGenerator<import("../../api/types.js").HealthPayload<import("../snirf/types.js").SnirfDataBlock, import("../snirf/types.js").SnirfDataBlock, import("../../api/types.js").HealthStandardProjection>, void, unknown>;
    }>;
}>;
