import type { ScopedSnirfOptions } from "../snirf/scoped-device.js";
/** Exact native SubjectID/tags plus a caller-owned canonical standard recording. */
export type NirxSnirfOptions<Input> = ScopedSnirfOptions<Input>;
/** Host-attested standard SNIRF1.0/1.1. Familiar finite getNirs/stream and scoped
 * native probe/aux/stim/measurement/extension APIs retain raw units/clocks/types.
 * This is not a native NIRx folder/.nirs parser or current model attestation. */
export declare function nirxSnirfDevice<Input>(options: NirxSnirfOptions<Input>): Readonly<{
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
