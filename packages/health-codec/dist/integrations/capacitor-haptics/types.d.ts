/** Pinned @capacitor/haptics8.0.2 strings;no plugin import or enum dependency. */
export type CapacitorImpactStyle = "HEAVY" | "MEDIUM" | "LIGHT";
export type CapacitorNotificationType = "SUCCESS" | "WARNING" | "ERROR";
/** SDK declarations promise void. Native bridge acknowledgements can be empty objects/null;the adapter keeps the actual payload. */
export type CapacitorHapticsAcknowledgement = void | null | Readonly<Record<string, unknown>>;
export interface CapacitorImpactOptions {
    readonly style: CapacitorImpactStyle;
}
export interface CapacitorNotificationOptions {
    readonly type: CapacitorNotificationType;
}
export interface CapacitorVibrateOptions {
    /** Positive integer milliseconds on the owned route;zero is not portable cancellation. */ readonly duration: number;
}
export interface CapacitorHapticsPlugin {
    impact(options?: CapacitorImpactOptions): Promise<CapacitorHapticsAcknowledgement>;
    notification(options?: CapacitorNotificationOptions): Promise<CapacitorHapticsAcknowledgement>;
    vibrate(options?: CapacitorVibrateOptions): Promise<CapacitorHapticsAcknowledgement>;
    /** Prepares selection feedback;not a vibration-start or general cancellation API. */ selectionStart(): Promise<CapacitorHapticsAcknowledgement>;
    selectionChanged(): Promise<CapacitorHapticsAcknowledgement>;
    /** Ends the selection interaction only;does not cancel impact/notification/vibration. */ selectionEnd(): Promise<CapacitorHapticsAcknowledgement>;
}
export type CapacitorHapticsMethod = keyof CapacitorHapticsPlugin;
export type CapacitorHapticsPlayRequest = {
    readonly kind: "impact";
    readonly options?: CapacitorImpactOptions;
} | {
    readonly kind: "notification";
    readonly options?: CapacitorNotificationOptions;
} | {
    readonly kind: "vibrate";
    readonly options?: CapacitorVibrateOptions;
};
export interface CapacitorHapticsLifecycle {
    readonly document?: Pick<Document, "visibilityState" | "addEventListener" | "removeEventListener">;
    readonly events?: Pick<EventTarget, "addEventListener" | "removeEventListener">;
}
export interface CapacitorHapticsOptions<P extends CapacitorHapticsPlugin = CapacitorHapticsPlugin> {
    /** Host-owned official plugin or an explicitly supplied compatible bridge. Never spread/enumerated by the adapter. */ readonly plugin?: P;
    /** Return the module object,for example ()=>import('@capacitor/haptics');never return the thenable plugin proxy directly from an async provider. Called only during connect/start. */ readonly loadPlugin?: () => Promise<{
        readonly Haptics: P;
    }>;
    /** Host-reported platform label,not an authenticated runtime check. */ readonly platform?: string;
    readonly targetUserId: string;
    readonly connectionId: string;
    /** Default5000,max60000ms for vibrate;omitted options still request the native300ms default. */ readonly maxDurationMs?: number;
    /** Default5000,max60000ms per plugin acknowledgement and loader. One native call at a time;no queue. */ readonly operationTimeoutMs?: number;
    /** Default1000,max10000ms to drain calls and end owned selection. Late cleanup retains the lease. */ readonly closeTimeoutMs?: number;
    /** Optional host output pacing,default0,max60000ms. Busy rejection,not delayed replay. */ readonly minOutputIntervalMs?: number;
    /** Defaults to available Window/document listeners. Mobile app-state changes should additionally abort the host lifecycle signal. */ readonly lifecycle?: CapacitorHapticsLifecycle;
}
export interface CapacitorHapticsSetup<P extends CapacitorHapticsPlugin> {
    readonly plugin?: P;
}
export interface CapacitorHapticsSource {
    readonly transport: "capacitor-haptics";
    readonly targetUserId: string;
    readonly connectionId: string;
    readonly platform: string;
}
export type CapacitorHapticsSelectionState = "inactive" | "starting" | "active" | "ending" | "uncertain";
export interface CapacitorHapticsProfile {
    readonly source: CapacitorHapticsSource;
    readonly auditedPluginVersion: "8.0.2";
    readonly methods: readonly CapacitorHapticsMethod[];
    readonly capabilities: {
        readonly physicalStop: false;
        readonly hardwareAvailable: "unknown";
        readonly durationCompletion: false;
        readonly selectionEndIsPhysicalStop: false;
    };
    readonly selection: CapacitorHapticsSelectionState;
    readonly limits: {
        readonly maxDurationMs: number;
        readonly operationTimeoutMs: number;
        readonly closeTimeoutMs: number;
        readonly minOutputIntervalMs: number;
        readonly maxConcurrentCalls: 1;
    };
}
export type CapacitorHapticsReceipt<P extends CapacitorHapticsPlugin, M extends CapacitorHapticsMethod> = M extends CapacitorHapticsMethod ? {
    readonly operation: M;
    readonly source: CapacitorHapticsSource;
    /** Native promise fulfilled,not measured physical output/duration completion. */ readonly outcome: "resolved";
    readonly request?: M extends "impact" | "notification" | "vibrate" ? Extract<CapacitorHapticsPlayRequest, {
        kind: M;
    }> : never;
    readonly raw: Awaited<ReturnType<P[M]>>;
} : never;
export interface CapacitorHapticsClose {
    readonly forced: boolean;
    readonly pendingRequests: number;
    readonly selectionEnd: "not-needed" | "pending" | "resolved" | "failed";
    readonly selectionEndRaw?: CapacitorHapticsAcknowledgement;
    /** No plugin physical-stop API exists. This field never says stopped. */ readonly outputStop: "not-requested" | "unsupported";
}
export declare class CapacitorHapticsError extends Error {
    readonly code: "input" | "unavailable" | "unsupported" | "busy" | "selection-required" | "closed" | "aborted" | "deadline" | "native";
    constructor(code: "input" | "unavailable" | "unsupported" | "busy" | "selection-required" | "closed" | "aborted" | "deadline" | "native", cause?: unknown);
}
export interface CapacitorHapticsConnection<P extends CapacitorHapticsPlugin> {
    readonly closed: boolean;
    readonly source: CapacitorHapticsSource;
    readonly closeResult: CapacitorHapticsClose | undefined;
    /** Complete original concrete plugin. Direct calls bypass owned selection/lifecycle/budgets and host command authorization. */ readonly api: {
        readonly plugin: P;
    };
    profile(): CapacitorHapticsProfile;
    play<const R extends CapacitorHapticsPlayRequest>(request: R, signal?: AbortSignal): Promise<CapacitorHapticsReceipt<P, R["kind"]>>;
    selectionStart(signal?: AbortSignal): Promise<CapacitorHapticsReceipt<P, "selectionStart">>;
    selectionChanged(signal?: AbortSignal): Promise<CapacitorHapticsReceipt<P, "selectionChanged">>;
    selectionEnd(signal?: AbortSignal): Promise<CapacitorHapticsReceipt<P, "selectionEnd">>;
    /** Ends owned selection after outstanding native acknowledgements settle. Does not cancel physical output. */ close(): Promise<CapacitorHapticsClose>;
    stats(): Readonly<{
        closed: boolean;
        pendingNativeRequests: number;
        pendingWaiters: number;
        selection: CapacitorHapticsSelectionState;
        outputIssued: boolean;
        leaseReleased: boolean;
        /** Live cleanup status can advance after the immutable close receipt's deadline. */ selectionEnd: CapacitorHapticsClose["selectionEnd"];
        readonly selectionEndRaw?: CapacitorHapticsAcknowledgement;
    }>;
}
