import type { HealthOperationContext } from "../../api/types.js";
import type { BhapticsSdk, BhapticsOptions, BhapticsLogin, BhapticsPlay, BhapticsClose } from "./types.js";
/** Inert definition. Start with app credentials; the caller supplies only its chosen SDK backend. */
export declare function bhapticsDevice<S extends BhapticsSdk, T extends BhapticsOptions<S>["targets"]>(options: BhapticsOptions<S, T>): Readonly<{
    id: "bhaptics";
    transport: "bhaptics-player";
    api: Readonly<{
        connection(): Readonly<{
            api: Readonly<{
                sdk: S;
                initialized: boolean;
                targets: Readonly<{ [K in keyof T]: import("./types.js").BhapticsTarget; }>;
                eventKeys: readonly string[];
                readonly lastNativeCloseResult: import("./types.js").BhapticsNativeClose | undefined;
            }>;
            readonly closed: boolean;
            readonly closeResult: {
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
            } | undefined;
            close: () => Promise<{
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
            }>;
            play(request: BhapticsPlay<Extract<keyof T, string>>, s?: AbortSignal): Promise<import("./types.js").BhapticsPlayReceipt>;
            stop(request?: {
                readonly requestId?: number;
            }, s?: AbortSignal): Promise<readonly import("./types.js").BhapticsStopReceipt[]>;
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
        }>;
        readonly lastCloseResult: BhapticsClose | undefined;
    }>;
    setup(request: BhapticsLogin, c: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: Readonly<{
            api: Readonly<{
                sdk: S;
                initialized: boolean;
                targets: Readonly<{ [K in keyof T]: import("./types.js").BhapticsTarget; }>;
                eventKeys: readonly string[];
                readonly lastNativeCloseResult: import("./types.js").BhapticsNativeClose | undefined;
            }>;
            readonly closed: boolean;
            readonly closeResult: {
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
            } | undefined;
            close: () => Promise<{
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
            }>;
            play(request: BhapticsPlay<Extract<keyof T, string>>, s?: AbortSignal): Promise<import("./types.js").BhapticsPlayReceipt>;
            stop(request?: {
                readonly requestId?: number;
            }, s?: AbortSignal): Promise<readonly import("./types.js").BhapticsStopReceipt[]>;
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
        }>;
    }>;
    disconnect(c: HealthOperationContext<Readonly<{
        api: Readonly<{
            sdk: S;
            initialized: boolean;
            targets: Readonly<{ [K in keyof T]: import("./types.js").BhapticsTarget; }>;
            eventKeys: readonly string[];
            readonly lastNativeCloseResult: import("./types.js").BhapticsNativeClose | undefined;
        }>;
        readonly closed: boolean;
        readonly closeResult: {
            readonly forced: boolean;
            readonly pendingRequests: number;
            readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
        } | undefined;
        close: () => Promise<{
            readonly forced: boolean;
            readonly pendingRequests: number;
            readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
        }>;
        play(request: BhapticsPlay<Extract<keyof T, string>>, s?: AbortSignal): Promise<import("./types.js").BhapticsPlayReceipt>;
        stop(request?: {
            readonly requestId?: number;
        }, s?: AbortSignal): Promise<readonly import("./types.js").BhapticsStopReceipt[]>;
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
    }>>): Promise<void>;
    getProfile(request: Record<string, never> | undefined, c: HealthOperationContext<Readonly<{
        api: Readonly<{
            sdk: S;
            initialized: boolean;
            targets: Readonly<{ [K in keyof T]: import("./types.js").BhapticsTarget; }>;
            eventKeys: readonly string[];
            readonly lastNativeCloseResult: import("./types.js").BhapticsNativeClose | undefined;
        }>;
        readonly closed: boolean;
        readonly closeResult: {
            readonly forced: boolean;
            readonly pendingRequests: number;
            readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
        } | undefined;
        close: () => Promise<{
            readonly forced: boolean;
            readonly pendingRequests: number;
            readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
        }>;
        play(request: BhapticsPlay<Extract<keyof T, string>>, s?: AbortSignal): Promise<import("./types.js").BhapticsPlayReceipt>;
        stop(request?: {
            readonly requestId?: number;
        }, s?: AbortSignal): Promise<readonly import("./types.js").BhapticsStopReceipt[]>;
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
    }>>): Promise<import("../../api/types.js").HealthPayload<{
        protocol: string;
        initialized: boolean;
        targets: Readonly<{ [K in keyof T]: import("./types.js").BhapticsTarget; }>;
        eventKeys: readonly string[];
    }, {
        initialized: boolean;
    }, never>>;
    getDevices(request: Record<string, never> | undefined, c: HealthOperationContext<Readonly<{
        api: Readonly<{
            sdk: S;
            initialized: boolean;
            targets: Readonly<{ [K in keyof T]: import("./types.js").BhapticsTarget; }>;
            eventKeys: readonly string[];
            readonly lastNativeCloseResult: import("./types.js").BhapticsNativeClose | undefined;
        }>;
        readonly closed: boolean;
        readonly closeResult: {
            readonly forced: boolean;
            readonly pendingRequests: number;
            readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
        } | undefined;
        close: () => Promise<{
            readonly forced: boolean;
            readonly pendingRequests: number;
            readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
        }>;
        play(request: BhapticsPlay<Extract<keyof T, string>>, s?: AbortSignal): Promise<import("./types.js").BhapticsPlayReceipt>;
        stop(request?: {
            readonly requestId?: number;
        }, s?: AbortSignal): Promise<readonly import("./types.js").BhapticsStopReceipt[]>;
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
    }>>): Promise<import("../../api/types.js").HealthPayload<readonly import("./types.js").BhapticsDeviceInfo[], string, never>>;
    commands: Readonly<{
        play: (r: BhapticsPlay<Extract<keyof T, string>>, c: HealthOperationContext<Readonly<{
            api: Readonly<{
                sdk: S;
                initialized: boolean;
                targets: Readonly<{ [K in keyof T]: import("./types.js").BhapticsTarget; }>;
                eventKeys: readonly string[];
                readonly lastNativeCloseResult: import("./types.js").BhapticsNativeClose | undefined;
            }>;
            readonly closed: boolean;
            readonly closeResult: {
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
            } | undefined;
            close: () => Promise<{
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
            }>;
            play(request: BhapticsPlay<Extract<keyof T, string>>, s?: AbortSignal): Promise<import("./types.js").BhapticsPlayReceipt>;
            stop(request?: {
                readonly requestId?: number;
            }, s?: AbortSignal): Promise<readonly import("./types.js").BhapticsStopReceipt[]>;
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
        }>>) => Promise<import("./types.js").BhapticsPlayReceipt>;
        stop: (r: {
            readonly requestId?: number;
        } | undefined, c: HealthOperationContext<Readonly<{
            api: Readonly<{
                sdk: S;
                initialized: boolean;
                targets: Readonly<{ [K in keyof T]: import("./types.js").BhapticsTarget; }>;
                eventKeys: readonly string[];
                readonly lastNativeCloseResult: import("./types.js").BhapticsNativeClose | undefined;
            }>;
            readonly closed: boolean;
            readonly closeResult: {
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
            } | undefined;
            close: () => Promise<{
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
            }>;
            play(request: BhapticsPlay<Extract<keyof T, string>>, s?: AbortSignal): Promise<import("./types.js").BhapticsPlayReceipt>;
            stop(request?: {
                readonly requestId?: number;
            }, s?: AbortSignal): Promise<readonly import("./types.js").BhapticsStopReceipt[]>;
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
        }>>) => Promise<readonly import("./types.js").BhapticsStopReceipt[]>;
        status: (r: Record<string, never> | undefined, c: HealthOperationContext<Readonly<{
            api: Readonly<{
                sdk: S;
                initialized: boolean;
                targets: Readonly<{ [K in keyof T]: import("./types.js").BhapticsTarget; }>;
                eventKeys: readonly string[];
                readonly lastNativeCloseResult: import("./types.js").BhapticsNativeClose | undefined;
            }>;
            readonly closed: boolean;
            readonly closeResult: {
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
            } | undefined;
            close: () => Promise<{
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
            }>;
            play(request: BhapticsPlay<Extract<keyof T, string>>, s?: AbortSignal): Promise<import("./types.js").BhapticsPlayReceipt>;
            stop(request?: {
                readonly requestId?: number;
            }, s?: AbortSignal): Promise<readonly import("./types.js").BhapticsStopReceipt[]>;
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
        }>>) => Promise<Readonly<{
            connected: boolean;
            requests: readonly {
                requestId: number;
                playing: boolean;
            }[];
            unknownOutput: boolean;
        }>>;
        mappings: (r: Record<string, never> | undefined, c: HealthOperationContext<Readonly<{
            api: Readonly<{
                sdk: S;
                initialized: boolean;
                targets: Readonly<{ [K in keyof T]: import("./types.js").BhapticsTarget; }>;
                eventKeys: readonly string[];
                readonly lastNativeCloseResult: import("./types.js").BhapticsNativeClose | undefined;
            }>;
            readonly closed: boolean;
            readonly closeResult: {
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
            } | undefined;
            close: () => Promise<{
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").BhapticsNativeClose;
            }>;
            play(request: BhapticsPlay<Extract<keyof T, string>>, s?: AbortSignal): Promise<import("./types.js").BhapticsPlayReceipt>;
            stop(request?: {
                readonly requestId?: number;
            }, s?: AbortSignal): Promise<readonly import("./types.js").BhapticsStopReceipt[]>;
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
        }>>) => Promise<import("./types.js").BhapticsJson<import("./types.js").BhapticsMapping>>;
    }>;
}>;
