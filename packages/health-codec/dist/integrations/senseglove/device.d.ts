import type { HealthOperationContext } from "../../api/types.js";
import type { SenseGloveHost, SenseGloveModel, SenseGloveOptions, SenseGloveSelection, SenseGloveOutput, SenseGloveClose } from "./types.js";
/** Inert common definition. Native transport and SDK startup remain app-owned and independently selected. */
export declare function senseGloveDevice<H extends SenseGloveHost, M extends SenseGloveModel>(options: SenseGloveOptions<H, M>): Readonly<{
    id: "senseglove";
    transport: "sgcore-native";
    api: Readonly<{
        connection(): Readonly<{
            api: Readonly<{
                host: H;
                opened: import("./types.js").SenseGloveOpened<M>;
                readonly lastNativeCloseResult: import("./types.js").SenseGloveNativeClose | undefined;
            }>;
            readonly closed: boolean;
            readonly closeResult: {
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
            } | undefined;
            close: () => Promise<{
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
            }>;
            read(s?: AbortSignal): Promise<import("./types.js").SenseGloveFrame<M>>;
            output(request: SenseGloveOutput<M>, s?: AbortSignal): Promise<import("./types.js").SenseGloveOutputReceipt>;
            stop(s?: AbortSignal): Promise<import("./types.js").SenseGloveStop>;
            devices(s?: AbortSignal): Promise<readonly import("./types.js").SenseGloveProfile<SenseGloveModel>[]>;
            calibration(action: "reset" | "end" | "load-profile", s?: AbortSignal): Promise<{
                readonly completed: true;
            }>;
            sensorMode(mode: M extends "nova2" ? "normalized" | "raw" : never, s?: AbortSignal): Promise<{
                readonly sent: boolean;
            }>;
        }>;
        readonly lastCloseResult: SenseGloveClose | undefined;
    }>;
    setup(r: Omit<SenseGloveSelection<M>, "model">, c: HealthOperationContext): Promise<{
        readonly status: 'ready';
        readonly session: Readonly<{
            api: Readonly<{
                host: H;
                opened: import("./types.js").SenseGloveOpened<M>;
                readonly lastNativeCloseResult: import("./types.js").SenseGloveNativeClose | undefined;
            }>;
            readonly closed: boolean;
            readonly closeResult: {
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
            } | undefined;
            close: () => Promise<{
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
            }>;
            read(s?: AbortSignal): Promise<import("./types.js").SenseGloveFrame<M>>;
            output(request: SenseGloveOutput<M>, s?: AbortSignal): Promise<import("./types.js").SenseGloveOutputReceipt>;
            stop(s?: AbortSignal): Promise<import("./types.js").SenseGloveStop>;
            devices(s?: AbortSignal): Promise<readonly import("./types.js").SenseGloveProfile<SenseGloveModel>[]>;
            calibration(action: "reset" | "end" | "load-profile", s?: AbortSignal): Promise<{
                readonly completed: true;
            }>;
            sensorMode(mode: M extends "nova2" ? "normalized" | "raw" : never, s?: AbortSignal): Promise<{
                readonly sent: boolean;
            }>;
        }>;
    }>;
    disconnect(c: HealthOperationContext<Readonly<{
        api: Readonly<{
            host: H;
            opened: import("./types.js").SenseGloveOpened<M>;
            readonly lastNativeCloseResult: import("./types.js").SenseGloveNativeClose | undefined;
        }>;
        readonly closed: boolean;
        readonly closeResult: {
            readonly forced: boolean;
            readonly pendingRequests: number;
            readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
        } | undefined;
        close: () => Promise<{
            readonly forced: boolean;
            readonly pendingRequests: number;
            readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
        }>;
        read(s?: AbortSignal): Promise<import("./types.js").SenseGloveFrame<M>>;
        output(request: SenseGloveOutput<M>, s?: AbortSignal): Promise<import("./types.js").SenseGloveOutputReceipt>;
        stop(s?: AbortSignal): Promise<import("./types.js").SenseGloveStop>;
        devices(s?: AbortSignal): Promise<readonly import("./types.js").SenseGloveProfile<SenseGloveModel>[]>;
        calibration(action: "reset" | "end" | "load-profile", s?: AbortSignal): Promise<{
            readonly completed: true;
        }>;
        sensorMode(mode: M extends "nova2" ? "normalized" | "raw" : never, s?: AbortSignal): Promise<{
            readonly sent: boolean;
        }>;
    }>>): Promise<void>;
    getProfile(r: Record<string, never> | undefined, c: HealthOperationContext<Readonly<{
        api: Readonly<{
            host: H;
            opened: import("./types.js").SenseGloveOpened<M>;
            readonly lastNativeCloseResult: import("./types.js").SenseGloveNativeClose | undefined;
        }>;
        readonly closed: boolean;
        readonly closeResult: {
            readonly forced: boolean;
            readonly pendingRequests: number;
            readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
        } | undefined;
        close: () => Promise<{
            readonly forced: boolean;
            readonly pendingRequests: number;
            readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
        }>;
        read(s?: AbortSignal): Promise<import("./types.js").SenseGloveFrame<M>>;
        output(request: SenseGloveOutput<M>, s?: AbortSignal): Promise<import("./types.js").SenseGloveOutputReceipt>;
        stop(s?: AbortSignal): Promise<import("./types.js").SenseGloveStop>;
        devices(s?: AbortSignal): Promise<readonly import("./types.js").SenseGloveProfile<SenseGloveModel>[]>;
        calibration(action: "reset" | "end" | "load-profile", s?: AbortSignal): Promise<{
            readonly completed: true;
        }>;
        sensorMode(mode: M extends "nova2" ? "normalized" | "raw" : never, s?: AbortSignal): Promise<{
            readonly sent: boolean;
        }>;
    }>>): Promise<import("../../api/types.js").HealthPayload<import("./types.js").SenseGloveProfile<M>, import("./types.js").SenseGloveOpened<M>, never>>;
    getDevices(r: Record<string, never> | undefined, c: HealthOperationContext<Readonly<{
        api: Readonly<{
            host: H;
            opened: import("./types.js").SenseGloveOpened<M>;
            readonly lastNativeCloseResult: import("./types.js").SenseGloveNativeClose | undefined;
        }>;
        readonly closed: boolean;
        readonly closeResult: {
            readonly forced: boolean;
            readonly pendingRequests: number;
            readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
        } | undefined;
        close: () => Promise<{
            readonly forced: boolean;
            readonly pendingRequests: number;
            readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
        }>;
        read(s?: AbortSignal): Promise<import("./types.js").SenseGloveFrame<M>>;
        output(request: SenseGloveOutput<M>, s?: AbortSignal): Promise<import("./types.js").SenseGloveOutputReceipt>;
        stop(s?: AbortSignal): Promise<import("./types.js").SenseGloveStop>;
        devices(s?: AbortSignal): Promise<readonly import("./types.js").SenseGloveProfile<SenseGloveModel>[]>;
        calibration(action: "reset" | "end" | "load-profile", s?: AbortSignal): Promise<{
            readonly completed: true;
        }>;
        sensorMode(mode: M extends "nova2" ? "normalized" | "raw" : never, s?: AbortSignal): Promise<{
            readonly sent: boolean;
        }>;
    }>>): Promise<import("../../api/types.js").HealthPayload<readonly import("./types.js").SenseGloveProfile<SenseGloveModel>[], readonly import("./types.js").SenseGloveProfile<SenseGloveModel>[], never>>;
    /** Hand activity here means native hand kinematics/sensors, not an inferred activity label. */
    getActivity(r: Record<string, never> | undefined, c: HealthOperationContext<Readonly<{
        api: Readonly<{
            host: H;
            opened: import("./types.js").SenseGloveOpened<M>;
            readonly lastNativeCloseResult: import("./types.js").SenseGloveNativeClose | undefined;
        }>;
        readonly closed: boolean;
        readonly closeResult: {
            readonly forced: boolean;
            readonly pendingRequests: number;
            readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
        } | undefined;
        close: () => Promise<{
            readonly forced: boolean;
            readonly pendingRequests: number;
            readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
        }>;
        read(s?: AbortSignal): Promise<import("./types.js").SenseGloveFrame<M>>;
        output(request: SenseGloveOutput<M>, s?: AbortSignal): Promise<import("./types.js").SenseGloveOutputReceipt>;
        stop(s?: AbortSignal): Promise<import("./types.js").SenseGloveStop>;
        devices(s?: AbortSignal): Promise<readonly import("./types.js").SenseGloveProfile<SenseGloveModel>[]>;
        calibration(action: "reset" | "end" | "load-profile", s?: AbortSignal): Promise<{
            readonly completed: true;
        }>;
        sensorMode(mode: M extends "nova2" ? "normalized" | "raw" : never, s?: AbortSignal): Promise<{
            readonly sent: boolean;
        }>;
    }>>): Promise<import("../../api/types.js").HealthPayload<import("./types.js").SenseGloveFrame<M>, import("./types.js").SenseGloveFrame<M>, never>>;
    streams: Readonly<{
        /** Explicit latest-value cadence; no prefetch or timer while a frame is yielded. */
        activity(r: {
            readonly intervalMs: number;
        }, c: HealthOperationContext<Readonly<{
            api: Readonly<{
                host: H;
                opened: import("./types.js").SenseGloveOpened<M>;
                readonly lastNativeCloseResult: import("./types.js").SenseGloveNativeClose | undefined;
            }>;
            readonly closed: boolean;
            readonly closeResult: {
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
            } | undefined;
            close: () => Promise<{
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
            }>;
            read(s?: AbortSignal): Promise<import("./types.js").SenseGloveFrame<M>>;
            output(request: SenseGloveOutput<M>, s?: AbortSignal): Promise<import("./types.js").SenseGloveOutputReceipt>;
            stop(s?: AbortSignal): Promise<import("./types.js").SenseGloveStop>;
            devices(s?: AbortSignal): Promise<readonly import("./types.js").SenseGloveProfile<SenseGloveModel>[]>;
            calibration(action: "reset" | "end" | "load-profile", s?: AbortSignal): Promise<{
                readonly completed: true;
            }>;
            sensorMode(mode: M extends "nova2" ? "normalized" | "raw" : never, s?: AbortSignal): Promise<{
                readonly sent: boolean;
            }>;
        }>>): AsyncGenerator<import("../../api/types.js").HealthPayload<import("./types.js").SenseGloveFrame<M>, import("./types.js").SenseGloveFrame<M>, never>, never, unknown>;
    }>;
    commands: Readonly<{
        output: (r: SenseGloveOutput<M>, c: HealthOperationContext<Readonly<{
            api: Readonly<{
                host: H;
                opened: import("./types.js").SenseGloveOpened<M>;
                readonly lastNativeCloseResult: import("./types.js").SenseGloveNativeClose | undefined;
            }>;
            readonly closed: boolean;
            readonly closeResult: {
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
            } | undefined;
            close: () => Promise<{
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
            }>;
            read(s?: AbortSignal): Promise<import("./types.js").SenseGloveFrame<M>>;
            output(request: SenseGloveOutput<M>, s?: AbortSignal): Promise<import("./types.js").SenseGloveOutputReceipt>;
            stop(s?: AbortSignal): Promise<import("./types.js").SenseGloveStop>;
            devices(s?: AbortSignal): Promise<readonly import("./types.js").SenseGloveProfile<SenseGloveModel>[]>;
            calibration(action: "reset" | "end" | "load-profile", s?: AbortSignal): Promise<{
                readonly completed: true;
            }>;
            sensorMode(mode: M extends "nova2" ? "normalized" | "raw" : never, s?: AbortSignal): Promise<{
                readonly sent: boolean;
            }>;
        }>>) => Promise<import("./types.js").SenseGloveOutputReceipt>;
        stop: (r: Record<string, never> | undefined, c: HealthOperationContext<Readonly<{
            api: Readonly<{
                host: H;
                opened: import("./types.js").SenseGloveOpened<M>;
                readonly lastNativeCloseResult: import("./types.js").SenseGloveNativeClose | undefined;
            }>;
            readonly closed: boolean;
            readonly closeResult: {
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
            } | undefined;
            close: () => Promise<{
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
            }>;
            read(s?: AbortSignal): Promise<import("./types.js").SenseGloveFrame<M>>;
            output(request: SenseGloveOutput<M>, s?: AbortSignal): Promise<import("./types.js").SenseGloveOutputReceipt>;
            stop(s?: AbortSignal): Promise<import("./types.js").SenseGloveStop>;
            devices(s?: AbortSignal): Promise<readonly import("./types.js").SenseGloveProfile<SenseGloveModel>[]>;
            calibration(action: "reset" | "end" | "load-profile", s?: AbortSignal): Promise<{
                readonly completed: true;
            }>;
            sensorMode(mode: M extends "nova2" ? "normalized" | "raw" : never, s?: AbortSignal): Promise<{
                readonly sent: boolean;
            }>;
        }>>) => Promise<import("./types.js").SenseGloveStop>;
        calibration: (r: {
            readonly action: "reset" | "end" | "load-profile";
        }, c: HealthOperationContext<Readonly<{
            api: Readonly<{
                host: H;
                opened: import("./types.js").SenseGloveOpened<M>;
                readonly lastNativeCloseResult: import("./types.js").SenseGloveNativeClose | undefined;
            }>;
            readonly closed: boolean;
            readonly closeResult: {
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
            } | undefined;
            close: () => Promise<{
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
            }>;
            read(s?: AbortSignal): Promise<import("./types.js").SenseGloveFrame<M>>;
            output(request: SenseGloveOutput<M>, s?: AbortSignal): Promise<import("./types.js").SenseGloveOutputReceipt>;
            stop(s?: AbortSignal): Promise<import("./types.js").SenseGloveStop>;
            devices(s?: AbortSignal): Promise<readonly import("./types.js").SenseGloveProfile<SenseGloveModel>[]>;
            calibration(action: "reset" | "end" | "load-profile", s?: AbortSignal): Promise<{
                readonly completed: true;
            }>;
            sensorMode(mode: M extends "nova2" ? "normalized" | "raw" : never, s?: AbortSignal): Promise<{
                readonly sent: boolean;
            }>;
        }>>) => Promise<{
            readonly completed: true;
        }>;
        sensorMode: (r: {
            readonly mode: M extends "nova2" ? "raw" | "normalized" : never;
        }, c: HealthOperationContext<Readonly<{
            api: Readonly<{
                host: H;
                opened: import("./types.js").SenseGloveOpened<M>;
                readonly lastNativeCloseResult: import("./types.js").SenseGloveNativeClose | undefined;
            }>;
            readonly closed: boolean;
            readonly closeResult: {
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
            } | undefined;
            close: () => Promise<{
                readonly forced: boolean;
                readonly pendingRequests: number;
                readonly native: "deadline" | "failed" | "not-opened" | import("./types.js").SenseGloveNativeClose;
            }>;
            read(s?: AbortSignal): Promise<import("./types.js").SenseGloveFrame<M>>;
            output(request: SenseGloveOutput<M>, s?: AbortSignal): Promise<import("./types.js").SenseGloveOutputReceipt>;
            stop(s?: AbortSignal): Promise<import("./types.js").SenseGloveStop>;
            devices(s?: AbortSignal): Promise<readonly import("./types.js").SenseGloveProfile<SenseGloveModel>[]>;
            calibration(action: "reset" | "end" | "load-profile", s?: AbortSignal): Promise<{
                readonly completed: true;
            }>;
            sensorMode(mode: M extends "nova2" ? "normalized" | "raw" : never, s?: AbortSignal): Promise<{
                readonly sent: boolean;
            }>;
        }>>) => Promise<{
            readonly sent: boolean;
        }>;
    }>;
}>;
