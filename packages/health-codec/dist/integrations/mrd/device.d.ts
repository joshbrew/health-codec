import type { HealthOperationContext } from "../../api/types.js";
import type { MrdRecording } from "./types.js";
export interface MrdDeviceOptions<Input, Connection extends MrdRecording = MrdRecording> {
    readonly open: (input: Input, signal: AbortSignal) => Promise<Connection>;
    readonly transport?: "file" | "tcp" | "native";
}
/** Mixed schema/header/acquisition/image/waveform/intermediate/Pulseq stream: every native record is delivered once,without filtering or loss.
 * getImaging reads the next native record; stream('imaging') drains finite/session input under backpressure. */
export declare function mrdDevice<Input, Connection extends MrdRecording = MrdRecording>(options: MrdDeviceOptions<Input, Connection>): Readonly<{
    id: "mrd";
    transport: "file" | "native" | "tcp";
    api: Readonly<{
        connection: () => Connection | undefined;
    }>;
    setup(input: Input, context: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: Connection;
    }>;
    disconnect(context: HealthOperationContext<Connection>): Promise<void>;
    getImaging(_request: undefined, context: HealthOperationContext<Connection>): Promise<import("../../api/types.js").HealthPayload<import("./types.js").MrdRecord, import("./types.js").MrdRecord, import("../../api/types.js").HealthStandardProjection>>;
    streams: Readonly<{
        imaging(_request: undefined, context: HealthOperationContext<Connection>): AsyncGenerator<import("../../api/types.js").HealthPayload<import("./types.js").MrdRecord, import("./types.js").MrdRecord, import("../../api/types.js").HealthStandardProjection>, void, unknown>;
    }>;
}>;
