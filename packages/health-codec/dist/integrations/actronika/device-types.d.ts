import type { CallbackDeviceDefinition, LocalBufferStats } from '../../api/callback.js';
import type { HealthOperationContext, HealthPayload } from '../../api/types.js';
import type { ActronikaDeviceInfo, ActronikaConnectionCallbackRecord, ActronikaLogCallbackRecord, ActronikaDecodeOptions } from './types.js';
export interface ActronikaSelection {
    /** Exact native uint32 serial,1..0xFFFFFFFE. First-found0 and unavailable0xFFFFFFFF are rejected for setup. */
    readonly serialNumber: number;
    /** Explicit SDK Bluetooth1,USB2 or WiFi3. No auto-detect or audio backend is selected by the common handle. */
    readonly outputType: 1 | 2 | 3;
    /** Exact expected native signed model enum;unknown-1 is not a selected model. Not a compatibility certification. */
    readonly deviceType: number;
    /** Optional exact source firmware/version string. No numeric comparison or compatibility conversion is inferred. */
    readonly deviceVersion?: string;
}
export interface ActronikaOpenRequest {
    readonly sourceId: string;
    readonly selection: ActronikaSelection;
    readonly expectedSdkVersion: '1.6.1';
    /** Explicit opt-in to a host-owned SDK-global log callback. Logs are not per-device measurements. */
    readonly logs: boolean;
}
export interface ActronikaDescriptor {
    readonly sourceId: string;
    /** Unique host acquisition lifetime,not a native SDK instance number or a patient identity. */
    readonly sessionId: string;
    readonly sdkVersion: '1.6.1';
    /** Actual nonnegative native SDK instance ID. */
    readonly instanceId: number;
    readonly device: ActronikaDeviceInfo;
    readonly connectionState: 0;
    readonly logs: boolean;
}
interface ActronikaEnvelope {
    readonly sourceId: string;
    readonly sessionId: string;
    /** Strictly increasing safe integer across every selected callback. Never an SDK or UTC timestamp. */
    readonly sequence: number;
    /** Host receipt clock,nondecreasing bigint0..uint64max. The source callback itself contains no time. */
    readonly receivedMonotonicNs: bigint;
}
export interface ActronikaConnectionEvent extends ActronikaEnvelope {
    readonly recordType: 'ConnectionCallback';
    readonly scope: 'device';
    readonly record: ActronikaConnectionCallbackRecord;
}
export interface ActronikaLogEvent extends ActronikaEnvelope {
    readonly recordType: 'LogCallback';
    /** The SDK callback is global. sessionId identifies its owned forwarding lifetime,not the origin device of every log. */
    readonly scope: 'sdk-global';
    readonly record: ActronikaLogCallbackRecord;
}
export type ActronikaEvent = ActronikaConnectionEvent | ActronikaLogEvent;
/** Host-observed cleanup of only its owned SDK instance/callbacks. Does not certify physical haptic stop. */
export interface ActronikaNativeClose {
    readonly sourceId: string;
    readonly sessionId: string;
    readonly serialNumber: number;
    readonly outputType: 1 | 2 | 3;
    /** Null only when failed startup never obtained a native instance. */
    readonly instanceId: number | null;
    readonly callbacksDrained: boolean;
    readonly disconnected: boolean;
    readonly sdkReleased: boolean;
    /** Release only the SDK-global callback owned by this host,or true when none was acquired. */
    readonly ownedLogCallbackReleased: boolean;
    readonly forced: boolean;
}
export type ActronikaCloseResult<R extends ActronikaNativeClose = ActronikaNativeClose> = {
    readonly status: 'reported';
    readonly forced: boolean;
    readonly native: R;
} | {
    readonly status: 'unconfirmed';
    readonly forced: true;
    readonly code: 'source' | 'format' | 'deadline';
};
export interface ActronikaConnection {
    /** Own data property;verified before common readiness. */
    readonly descriptor: ActronikaDescriptor;
    readonly closed: boolean;
    /** Idempotently close owned resources,drain callbacks and release any owned SDK-wide log callback. */
    close(): ActronikaNativeClose | Promise<ActronikaNativeClose>;
}
/** Internal common lifecycle token. The original native connection remains under .api.connection(). */
export interface ActronikaSession {
    readonly closed: boolean;
    close(): Promise<void>;
}
export interface ActronikaCallbacks<O extends ActronikaEvent = ActronikaEvent> {
    /** Await delivery credit in pausable producers. Native callback threads must copy/bound their own queue and observe rejection.
     * Do not await an initial push before resolving open();common consumption begins after descriptor verification.
     */
    push(event: O): Promise<void>;
    /** Native loss/fault is terminal. Native exception text is not forwarded to common diagnostics. */
    fail(error?: unknown): void;
}
export interface ActronikaHost<C extends ActronikaConnection = ActronikaConnection, Api extends object = object, O extends ActronikaEvent = ActronikaEvent> {
    /** Exact original typed native tools. This must be an own data property;no accessor is executed during factory inspection. */
    readonly api: Api;
    /** Open only the pinned serial/output/model with an owned native instance and copied callbacks.
     * Check actual SDK/device identity and readiness before resolving. Own global log registration only when logs:true.
     * Honor signal during startup and acquisition. Failed open may carry an own closeResult receipt;missing cleanup stays uncertain.
     */
    open(request: ActronikaOpenRequest, callbacks: ActronikaCallbacks<O>, signal: AbortSignal): Promise<C>;
}
export interface ActronikaStartRequest {
    readonly signal?: AbortSignal;
}
export interface ActronikaDeviceOptions<H extends ActronikaHost, L extends boolean = false> {
    readonly host: H;
    readonly sourceId: string;
    readonly selection: ActronikaSelection;
    /** Default false. Enabling preserves native log scope/message as explicit data;no logger is configured by the core. */
    readonly logs?: L;
    readonly decode?: ActronikaDecodeOptions;
    /** Default4,max64;includes the reading held by an awaited consumer. */
    readonly maxBufferedReadings?: number;
    /** Logical queued-byte budget,default1MiB,max64MiB. Independent of per-envelope decode bounds. */
    readonly maxBufferedBytes?: number;
    /** Native cleanup-receipt wait,default5s,max30s. Late actual receipts remain observable. */
    readonly closeTimeoutMs?: number;
}
type Native<H extends ActronikaHost> = Awaited<ReturnType<H['open']>>;
type SourceEvent<H extends ActronikaHost> = Parameters<Parameters<H['open']>[1]['push']>[0];
type Event<H extends ActronikaHost, L extends boolean> = SourceEvent<H> & (L extends false ? ActronikaConnectionEvent : ActronikaEvent);
type Routes<H extends ActronikaHost, L extends boolean> = {
    events: {
        select(event: Event<H, L>): Event<H, L>;
    };
};
type Base<H extends ActronikaHost, L extends boolean> = CallbackDeviceDefinition<ActronikaStartRequest | undefined, ActronikaSession, Event<H, L>, Routes<H, L>>;
/** Bounded acquisition diagnostics,including the terminal connection event. Never caches SDK-global log records.
 * Available after successful setup until common disconnect;closed is the acquisition state,not the coordinator's readiness flag.
 */
export interface ActronikaStatus<D extends ActronikaDescriptor = ActronikaDescriptor, E extends ActronikaConnectionEvent = ActronikaConnectionEvent, R extends ActronikaNativeClose = ActronikaNativeClose> {
    readonly descriptor: D;
    readonly closed: boolean;
    readonly lastConnectionEvent: E | null;
    readonly lastFailure: ActronikaDeviceFailure | null;
    /** May change from unconfirmed to reported after genuinely late native cleanup;no polling is started. */
    readonly cleanup: ActronikaCloseResult<R> | null;
    readonly validated: number;
    readonly lastSequence: number;
    readonly lastReceivedMonotonicNs: bigint | null;
}
export type ActronikaDeviceDefinition<H extends ActronikaHost, L extends boolean = false> = Omit<Base<H, L>, 'api'> & {
    readonly getProfile: (request: Record<string, never> | undefined, context: HealthOperationContext<ActronikaSession>) => HealthPayload<Native<H>['descriptor'], Native<H>['descriptor']>;
    readonly commands: {
        /** Read-only cached diagnostics. No native call,log history,reconnect or output. Reserved independently of pending event reads. */
        readonly status: (request: Record<string, never> | undefined, context: HealthOperationContext<ActronikaSession>) => ActronikaStatus<Native<H>['descriptor'], SourceEvent<H> & ActronikaConnectionEvent, Awaited<ReturnType<Native<H>['close']>>>;
    };
    readonly reservedCommands: readonly ['status'];
    readonly api: {
        readonly native: H['api'];
        /** Original connection,including provider-specific methods. After manually closing it,disconnect the common handle too. */
        connection(): Native<H>;
        stats(): LocalBufferStats & {
            readonly validated: number;
            readonly lastSequence: number;
            readonly lastReceivedMonotonicNs: bigint | undefined;
        };
        readonly lastCloseResult: ActronikaCloseResult<Awaited<ReturnType<Native<H>['close']>>> | undefined;
        readonly lastFailure: ActronikaDeviceFailure | undefined;
        /** Latest identity-checked connection event,including a terminal source state. One bounded snapshot,no log/history cache.
         * A terminal event may be cleared from the delivery queue during immediate source shutdown;it remains here for inspection.
         */
        readonly lastConnectionEvent: (SourceEvent<H> & ActronikaConnectionEvent) | undefined;
    };
};
export type ActronikaDeviceFailure = 'input' | 'identity' | 'format' | 'capacity' | 'source' | 'closed' | 'aborted' | 'busy' | 'ownership';
export {};
