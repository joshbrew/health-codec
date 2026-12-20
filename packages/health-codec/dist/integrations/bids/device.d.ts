import type { HealthOperationContext } from "../../api/types.js";
import type { BidsFile, BidsOptions, BidsDataset, BidsImagingRequest } from "./types.js";
/** Common metadata workflow; native .api.connection() provides file sources for explicit NIfTI/EEG/NIRS readers.
 * Imaging results contain metadata/provenance, not implicitly loaded pixels. */
export declare function bidsDevice(options?: Omit<BidsOptions, "signal">): Readonly<{
    id: "bids";
    transport: "file";
    api: Readonly<{
        connection: () => BidsDataset | undefined;
    }>;
    setup(files: readonly BidsFile[], context: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: BidsDataset;
    }>;
    disconnect(context: HealthOperationContext<BidsDataset>): Promise<void>;
    getImaging(request: BidsImagingRequest, context: HealthOperationContext<BidsDataset>): Promise<import("../../api/types.js").HealthPayload<import("./types.js").BidsMetadataResult, import("./types.js").BidsMetadataResult, import("../../api/types.js").HealthStandardProjection>>;
    streams: Readonly<{
        imaging(request: readonly BidsImagingRequest[], context: HealthOperationContext<BidsDataset>): AsyncGenerator<import("../../api/types.js").HealthPayload<import("./types.js").BidsMetadataResult, import("./types.js").BidsMetadataResult, import("../../api/types.js").HealthStandardProjection>, void, unknown>;
    }>;
}>;
