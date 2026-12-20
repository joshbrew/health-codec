import type { BhapticsSdk, BhapticsOptions, BhapticsLogin, BhapticsPlay, BhapticsStopReceipt, BhapticsNativeClose, BhapticsPlayReceipt, BhapticsTarget } from "./types.js";
/** Own one initialized SDK namespace. No SDK loading, automatic polling, Player launch or motor test.
 * An SDK request ID is not evidence of physical actuation. Raw SDK access bypasses managed ownership.
 * Signals/deadlines end admission immediately; cleanup waits for late native results before scoped stop.
 */
export declare function connectBhaptics<S extends BhapticsSdk, T extends BhapticsOptions<S>["targets"]>(options: BhapticsOptions<S, T>, login: BhapticsLogin, signal?: AbortSignal): Promise<Readonly<{
    api: Readonly<{
        sdk: S;
        initialized: boolean;
        targets: Readonly<{ [K in keyof T]: BhapticsTarget; }>;
        eventKeys: readonly string[];
        readonly lastNativeCloseResult: BhapticsNativeClose | undefined;
    }>;
    readonly closed: boolean;
    readonly closeResult: {
        readonly forced: boolean;
        readonly pendingRequests: number;
        readonly native: "deadline" | "failed" | "not-opened" | BhapticsNativeClose;
    } | undefined;
    close: () => Promise<{
        readonly forced: boolean;
        readonly pendingRequests: number;
        readonly native: "deadline" | "failed" | "not-opened" | BhapticsNativeClose;
    }>;
    play(request: BhapticsPlay<Extract<keyof T, string>>, s?: AbortSignal): Promise<BhapticsPlayReceipt>;
    stop(request?: {
        readonly requestId?: number;
    }, s?: AbortSignal): Promise<readonly BhapticsStopReceipt[]>;
    devices(s?: AbortSignal): Promise<import("./types.js").BhapticsJson<import("./types.js").BhapticsDeviceInfo>>;
    mappings(s?: AbortSignal): Promise<import("./types.js").BhapticsJson<import("./types.js").BhapticsMapping>>;
    status(s?: AbortSignal): Promise<Readonly<{
        connected: boolean;
        requests: readonly {
            requestId: number;
            playing: boolean;
        }[];
        unknownOutput: boolean;
    }>>;
}>>;
export type BhapticsConnection<S extends BhapticsSdk = BhapticsSdk, T extends BhapticsOptions<S>["targets"] = BhapticsOptions<S>["targets"]> = Awaited<ReturnType<typeof connectBhaptics<S, T>>>;
