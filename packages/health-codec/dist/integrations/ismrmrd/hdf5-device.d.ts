import type { HealthOperationContext } from "../../api/types.js";
import type { IsmrmrdHdf5Recording, IsmrmrdHdf5Read, IsmrmrdHdf5Stream } from "./hdf5-types.js";
export interface IsmrmrdHdf5DeviceOptions<Input, Connection extends IsmrmrdHdf5Recording = IsmrmrdHdf5Recording> {
    readonly open: (input: Input, signal: AbortSignal) => Promise<Connection>;
}
/** Common finite-file imaging workflow. Choose a native dataset family;no cross-dataset time/order association is guessed. */
export declare function ismrmrdHdf5Device<Input, Connection extends IsmrmrdHdf5Recording = IsmrmrdHdf5Recording>(options: IsmrmrdHdf5DeviceOptions<Input, Connection>): Readonly<{
    id: "ismrmrd-hdf5";
    transport: "file";
    api: Readonly<{
        connection: () => Connection | undefined;
    }>;
    setup(input: Input, ctx: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: Connection;
    }>;
    disconnect(ctx: HealthOperationContext<Connection>): Promise<void>;
    getImaging(request: IsmrmrdHdf5Read, ctx: HealthOperationContext<Connection>): Promise<import("../../api/types.js").HealthPayload<import("./hdf5-types.js").IsmrmrdHdf5Acquisition | import("./hdf5-types.js").IsmrmrdHdf5Array | import("./hdf5-types.js").IsmrmrdHdf5Image | import("./hdf5-types.js").IsmrmrdHdf5Text | import("./hdf5-types.js").IsmrmrdHdf5Waveform, Uint8Array<ArrayBufferLike>, never>>;
    streams: Readonly<{
        imaging(request: IsmrmrdHdf5Stream, ctx: HealthOperationContext<Connection>): AsyncGenerator<import("../../api/types.js").HealthPayload<import("./hdf5-types.js").IsmrmrdHdf5Acquisition | import("./hdf5-types.js").IsmrmrdHdf5Array | import("./hdf5-types.js").IsmrmrdHdf5Image | import("./hdf5-types.js").IsmrmrdHdf5Text | import("./hdf5-types.js").IsmrmrdHdf5Waveform, Uint8Array<ArrayBufferLike>, never>, void, unknown>;
    }>;
}>;
