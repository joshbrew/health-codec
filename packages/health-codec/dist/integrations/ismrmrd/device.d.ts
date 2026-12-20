import type { HealthOperationContext } from "../../api/types.js";
import type { IsmrmrdRecording } from "./types.js";
export interface IsmrmrdDeviceOptions<Input, Connection extends IsmrmrdRecording = IsmrmrdRecording> {
    readonly open: (input: Input, signal: AbortSignal) => Promise<Connection>;
    readonly transport?: "file" | "tcp" | "native";
}
/** Mixed acquisition/image/waveform/config stream: each message is delivered once,without filtering or loss.
 * getImaging reads the next native record; stream('imaging') drains finite/session input under backpressure. */
export declare function ismrmrdDevice<Input, Connection extends IsmrmrdRecording = IsmrmrdRecording>(options: IsmrmrdDeviceOptions<Input, Connection>): Readonly<{
    id: "ismrmrd";
    transport: "file" | "native" | "tcp";
    api: Readonly<{
        connection: () => Connection | undefined;
    }>;
    setup(input: Input, context: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: Connection;
    }>;
    disconnect(context: HealthOperationContext<Connection>): Promise<void>;
    getImaging(_request: undefined, context: HealthOperationContext<Connection>): Promise<import("../../api/types.js").HealthPayload<import("./types.js").IsmrmrdMessage, import("./types.js").IsmrmrdMessage, import("../../api/types.js").HealthStandardProjection>>;
    streams: Readonly<{
        imaging(_request: undefined, context: HealthOperationContext<Connection>): AsyncGenerator<import("../../api/types.js").HealthPayload<import("./types.js").IsmrmrdMessage, import("./types.js").IsmrmrdMessage, import("../../api/types.js").HealthStandardProjection>, void, unknown>;
    }>;
}>;
