import type { ScopedSnirfOptions } from "../snirf/scoped-device.js";
/** Canonical standard SNIRF1.0/1.1 subject-scoped options. Exact native SubjectID
 * and optional observed tags are host requirements,not authorization by metadata. */
export type ArtinisSnirfOptions<Input> = ScopedSnirfOptions<Input>;
/** Host-attested Artinis standard export;no proprietary .oxy3/.oxy4 parser or
 * guessed manufacturer tag. getNirs/finite stream and scoped native probe,
 * aux/stim/measurement/extension reads preserve original types,units and clocks. */
export declare function artinisSnirfDevice<Input>(options: ArtinisSnirfOptions<Input>): Readonly<{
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
