import type { HealthOperationContext } from '../../api/types.js';
import type { createCorosClient, CorosReadArguments } from './cloud/client.js';
/** Common COROS reads retain complete native MCP content/structuredContent/isError; human-readable reports are not recast as numeric sensor arrays. */
export declare function corosDevice(client: ReturnType<typeof createCorosClient>): Readonly<{
    id: 'coros';
    transport: "cloud";
    api: Readonly<{
        call: <K extends import("./cloud/tools.js").CorosReadTool>(name: K, ...args: {} extends CorosReadArguments[K] ? [input?: CorosReadArguments[K] | undefined, options?: {
            signal?: AbortSignal;
        } | undefined] : [input: CorosReadArguments[K], options?: {
            signal?: AbortSignal;
        } | undefined]) => Promise<import("./cloud/tools.js").CorosToolResult>;
        tools: Readonly<import("./cloud/client.js").CorosNativeTools>;
        listTools(input?: {
            cursor?: string;
            signal?: AbortSignal;
        }): Promise<import("./cloud/tools.js").CorosToolPage>;
        readonly closed: boolean;
        close(): Promise<void>;
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: Readonly<{
            call: <K extends import("./cloud/tools.js").CorosReadTool>(name: K, ...args: {} extends CorosReadArguments[K] ? [input?: CorosReadArguments[K] | undefined, options?: {
                signal?: AbortSignal;
            } | undefined] : [input: CorosReadArguments[K], options?: {
                signal?: AbortSignal;
            } | undefined]) => Promise<import("./cloud/tools.js").CorosToolResult>;
            tools: Readonly<import("./cloud/client.js").CorosNativeTools>;
            listTools(input?: {
                cursor?: string;
                signal?: AbortSignal;
            }): Promise<import("./cloud/tools.js").CorosToolPage>;
            readonly closed: boolean;
            close(): Promise<void>;
        }>;
    };
    disconnect: () => Promise<void>;
    getSleep: (input: CorosReadArguments['querySleepOverview'] | undefined, ctx: HealthOperationContext) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/tools.js").CorosToolResult, import("./cloud/tools.js").CorosToolResult, import("../../api/types.js").HealthStandardProjection>>;
    getHrv: (input: Partial<CorosReadArguments['querySleepHrv']> | undefined, ctx: HealthOperationContext) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/tools.js").CorosToolResult, import("./cloud/tools.js").CorosToolResult, import("../../api/types.js").HealthStandardProjection>>;
    getHeartRate: (input: (CorosReadArguments['queryAvgHeartRate'] & {
        kind?: 'average' | 'resting';
    }) | undefined, ctx: HealthOperationContext) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/tools.js").CorosToolResult, import("./cloud/tools.js").CorosToolResult, import("../../api/types.js").HealthStandardProjection>>;
    getActivity: (input: Partial<CorosReadArguments['querySportRecords']> | undefined, ctx: HealthOperationContext) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/tools.js").CorosToolResult, import("./cloud/tools.js").CorosToolResult, import("../../api/types.js").HealthStandardProjection>>;
    getProfile: (_input: undefined, ctx: HealthOperationContext) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/tools.js").CorosToolResult, import("./cloud/tools.js").CorosToolResult, import("../../api/types.js").HealthStandardProjection>>;
    getDevices: (_input: undefined, ctx: HealthOperationContext) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/tools.js").CorosToolResult, import("./cloud/tools.js").CorosToolResult, import("../../api/types.js").HealthStandardProjection>>;
}>;
