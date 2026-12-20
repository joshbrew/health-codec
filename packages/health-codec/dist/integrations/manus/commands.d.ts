import type { ManusVibrationReceipt, ManusStopReceipt } from "./native-haptics.js";
import type { ManusHapticsSetup, ManusHapticsHost, ManusOutputRequest, ManusStopRequest, ManusStatusRequest } from "./device-types.js";
import type { ManusDecodeOptions } from "./reader.js";
import type { ManusSdk } from "./types.js";
/** Only map native queue-busy or fenced stale intents to this class. SDK/source failures must reject normally. */
export declare class ManusHostCommandError extends Error {
    readonly code: "busy" | "superseded";
    constructor(code: "busy" | "superseded");
}
export declare function hapticsSetup(input: unknown, sessionId: number): ManusHapticsSetup;
/** One SDK lifetime. No timer owns actuation here:all holds/stops run in the native Service. */
export declare class ManusControls {
    readonly policy: ManusHapticsSetup;
    private host;
    private selected;
    private signal;
    private close;
    private limits;
    private timeoutMs;
    private closeTimeoutMs;
    private pending;
    private stopping;
    private epochs;
    private accepted;
    private stops;
    private statusBusy;
    private quarantineRequired;
    get requiresQuarantine(): boolean;
    constructor(policy: ManusHapticsSetup, host: ManusHapticsHost, selected: readonly ManusSdk.GloveLandscapeData[], signal: AbortSignal, close: () => Promise<unknown>, limits: ManusDecodeOptions, timeoutMs: number, closeTimeoutMs: number);
    get lastStops(): readonly ManusStopReceipt[];
    private check;
    private glove;
    private intent;
    private call;
    private failed;
    output(input: ManusOutputRequest, signal?: AbortSignal): Promise<ManusVibrationReceipt>;
    stop(input: ManusStopRequest, signal?: AbortSignal): Promise<ManusStopReceipt>;
    status(input: ManusStatusRequest | undefined, signal?: AbortSignal): Promise<import("./native-haptics.js").ManusHapticsStatus>;
}
