import type { HealthOperationContext } from "../../api/types.js";
import type { WfdbRecording, WfdbRead } from "./types.js";
/** Native waveform blocks are events,not inferred ECG/PPG/EEG measurements. Reads explicitly choose ranges; streams advance finitely under consumer demand. */
export declare function wfdbDevice<Input, C extends WfdbRecording = WfdbRecording>(options: {
    readonly open: (input: Input, signal: AbortSignal) => Promise<C>;
    readonly batchFrames?: number;
}): Readonly<{
    id: "wfdb";
    transport: "file";
    api: Readonly<{
        connection: () => C | undefined;
    }>;
    setup(input: Input, ctx: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: C;
    }>;
    disconnect(ctx: HealthOperationContext<C>): Promise<void>;
    getEvents: (request: WfdbRead, ctx: HealthOperationContext<C>) => Promise<import("../../api/types.js").HealthPayload<import("./types.js").WfdbBlock, import("./types.js").WfdbBlock, import("../../api/types.js").HealthStandardProjection>>;
    streams: Readonly<{
        events(request: {
            readonly startFrame?: bigint;
            readonly frames?: bigint;
        } | undefined, ctx: HealthOperationContext<C>): AsyncGenerator<import("../../api/types.js").HealthPayload<import("./types.js").WfdbBlock, import("./types.js").WfdbBlock, import("../../api/types.js").HealthStandardProjection>, void, unknown>;
    }>;
}>;
