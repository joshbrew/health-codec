import type { SenseGloveHost, SenseGloveModel, SenseGloveOptions, SenseGloveSelection, SenseGloveOpened, SenseGloveFrame, SenseGloveProfile, SenseGloveOutput, SenseGloveNativeClose } from "./types.js";
/** Exact-device native session; no native runtime, worker, timer poll or server is installed implicitly. */
export declare function connectSenseGlove<H extends SenseGloveHost, M extends SenseGloveModel>(options: SenseGloveOptions<H, M>, selection: Omit<SenseGloveSelection<M>, "model">, signal?: AbortSignal): Promise<Readonly<{
    api: Readonly<{
        host: H;
        opened: SenseGloveOpened<M>;
        readonly lastNativeCloseResult: SenseGloveNativeClose | undefined;
    }>;
    readonly closed: boolean;
    readonly closeResult: {
        readonly forced: boolean;
        readonly pendingRequests: number;
        readonly native: "deadline" | "failed" | "not-opened" | SenseGloveNativeClose;
    } | undefined;
    close: () => Promise<{
        readonly forced: boolean;
        readonly pendingRequests: number;
        readonly native: "deadline" | "failed" | "not-opened" | SenseGloveNativeClose;
    }>;
    /** SDK latest-value reads are not an atomic sensor acquisition or a world-space tracking estimate. */
    read(s?: AbortSignal): Promise<SenseGloveFrame<M>>;
    /** Complete replacement output on the leased glove, with an independently enforced native hold limit. */
    output(request: SenseGloveOutput<M>, s?: AbortSignal): Promise<import("./types.js").SenseGloveOutputReceipt>;
    stop(s?: AbortSignal): Promise<import("./types.js").SenseGloveStop>;
    devices(s?: AbortSignal): Promise<readonly SenseGloveProfile<SenseGloveModel>[]>;
    calibration(action: "reset" | "end" | "load-profile", s?: AbortSignal): Promise<{
        readonly completed: true;
    }>;
    sensorMode(mode: M extends "nova2" ? "raw" | "normalized" : never, s?: AbortSignal): Promise<{
        readonly sent: boolean;
    }>;
}>>;
export type SenseGloveConnection<H extends SenseGloveHost = SenseGloveHost, M extends SenseGloveModel = SenseGloveModel> = Awaited<ReturnType<typeof connectSenseGlove<H, M>>>;
