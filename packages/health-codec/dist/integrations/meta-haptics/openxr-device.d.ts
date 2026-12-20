import type { HealthOperationContext } from "../../api/types.js";
import type { OpenXrPcmHost, OpenXrPcmOptions, OpenXrPcmConnection, OpenXrPcmBlock, OpenXrPcmClose } from "./openxr-types.js";
/** Canonical inert common handle; select this entry plus only the app's chosen host transport. */
export declare function openXrPcmDevice<H extends OpenXrPcmHost>(options: OpenXrPcmOptions<H>): Readonly<{
    id: "openxr-pcm";
    transport: "openxr-native";
    api: Readonly<{
        connection(): OpenXrPcmConnection<H>;
        readonly lastCloseResult: OpenXrPcmClose | undefined;
    }>;
    setup(r: Record<string, never>, c: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: OpenXrPcmConnection<H>;
    }>;
    disconnect(c: HealthOperationContext<OpenXrPcmConnection<H>>): Promise<void>;
    getProfile(r: Record<string, never> | undefined, c: HealthOperationContext<OpenXrPcmConnection<H>>): Promise<import("../../api/types.js").HealthPayload<{
        protocol: string;
        binding: string;
        state: number;
    }, import("./openxr-types.js").OpenXrPcmOpened, never>>;
    commands: Readonly<{
        play: (r: OpenXrPcmBlock, c: HealthOperationContext<OpenXrPcmConnection<H>>) => Promise<import("./openxr-types.js").OpenXrPcmSubmitted>;
        getDeviceSampleRate: (r: Record<string, never> | undefined, c: HealthOperationContext<OpenXrPcmConnection<H>>) => Promise<import("./openxr-types.js").OpenXrPcmRate>;
        stop: (r: Record<string, never> | undefined, c: HealthOperationContext<OpenXrPcmConnection<H>>) => Promise<import("./openxr-types.js").OpenXrPcmResult>;
    }>;
}>;
