import type { HealthOperationContext } from "../../api/types.js";
import type { NiftiRecording, NiftiRead } from "./reader.js";
export interface NiftiDeviceOptions<Input, Connection extends NiftiRecording = NiftiRecording> {
    /** Fresh owned file; host chooses browser Blob/range source or optional Node worker. */
    readonly open: (input: Input, signal: AbortSignal) => Promise<Connection>;
    /** Default 16384 voxels; reduced automatically to fit the recording's byte ceiling. */ readonly batchVoxels?: number;
}
export interface NiftiStreamRead {
    readonly start?: bigint;
    /** Default remaining voxels to EOF. */ readonly count?: bigint;
}
/** Common setup/getImaging/stream('imaging') with a concrete native recording on .api.connection().
 * Each getter explicitly selects a range; streaming is finite and advances only with consumer demand. */
export declare function niftiDevice<Input, Connection extends NiftiRecording = NiftiRecording>(options: NiftiDeviceOptions<Input, Connection>): Readonly<{
    id: "nifti-file";
    transport: "file";
    api: Readonly<{
        connection: () => Connection | undefined;
    }>;
    setup(input: Input, context: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: Connection;
    }>;
    disconnect(context: HealthOperationContext<Connection>): Promise<void>;
    getImaging(request: NiftiRead, context: HealthOperationContext<Connection>): Promise<import("../../api/types.js").HealthPayload<import("./reader.js").NiftiBlock, import("./reader.js").NiftiBlock, import("../../api/types.js").HealthStandardProjection>>;
    streams: Readonly<{
        imaging(request: NiftiStreamRead | undefined, context: HealthOperationContext<Connection>): AsyncGenerator<import("../../api/types.js").HealthPayload<import("./reader.js").NiftiBlock, import("./reader.js").NiftiBlock, import("../../api/types.js").HealthStandardProjection>, void, unknown>;
    }>;
}>;
