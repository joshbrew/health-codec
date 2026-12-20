import type { HaplyDecodeOptions, HaplyEvent, HaplyFrame, HaplyJson, HaplyProbeSelection, HaplyHttpVersionResponse, HaplyRawMessage, HaplyWsInverse3StateUpdate, HaplyWsVerseGripStateUpdate, HaplyWsWirelessVerseGripStateUpdate } from './types.js';
import type { HaplyErrorCode } from './error.js';
/** Standard browser/Node22 WebSocket. Factories must return a new connecting socket,not a borrowed/open one. */
export interface HaplySocket {
    readonly url: string;
    readonly readyState: number;
    readonly protocol: string;
    readonly bufferedAmount: number;
    binaryType: string;
    send(data: string): void;
    close(code?: number, reason?: string): void;
    addEventListener(type: string, listener: EventListener): void;
    removeEventListener(type: string, listener: EventListener): void;
}
export interface HaplyConnectionLimits extends HaplyDecodeOptions {
    /** Exact3.5.x project_version;read from /version before a socket opens. No fallback/version inference. */ readonly expectedServiceVersion: string;
    readonly url: string;
    readonly fetch?: typeof globalThis.fetch;
    readonly socketFactory?: (url: string) => HaplySocket;
    /** Permanent connection lifetime,not merely startup cancellation. */ readonly signal?: AbortSignal;
    /** Entire version+socket+inventory startup,each state read+observer,and each event observer;default10s,max300s. Quiet event waits have no idle timer. */ readonly timeoutMs?: number;
    /** Finite socket disposal budget,default2s,max30s. A timeout never certifies a physical stop. */ readonly closeTimeoutMs?: number;
    /** Whole version-response bytes;default16KiB,max1MiB;at most1024 body chunks. */ readonly maxVersionBytes?: number;
    /** Existing socket bytes plus one probe;default64KiB,max1MiB. No send queue is added. */ readonly maxSendBytes?: number;
}
export type HaplyFamily = HaplyProbeSelection['family'];
export type HaplyNativeDevice<F extends HaplyFamily> = F extends 'inverse3' ? HaplyWsInverse3StateUpdate : F extends 'verse_grip' ? HaplyWsVerseGripStateUpdate : HaplyWsWirelessVerseGripStateUpdate;
/** Only activity is projected:positions/forces/motion stay in their native complete state,not invented sensor categories. */
export interface HaplyObservation<F extends HaplyFamily = HaplyFamily> {
    readonly family: F;
    readonly device: HaplyNativeDevice<F>;
    /** Full initial/last observed configuration,same immutable source tree;not a fabricated per-tick field. */ readonly configuration: Readonly<Record<string, HaplyJson>>;
    readonly sequence: number;
    /** Host receipt clock,not device acquisition UTC. */ readonly receivedTimeMs: number;
    readonly frame: HaplyFrame;
}
export interface HaplyMonitoringOptions<F extends HaplyFamily = HaplyFamily> extends HaplyConnectionLimits {
    readonly selection: {
        readonly family: F;
        readonly deviceId: string;
    };
    /** Native inventory/response packets include other devices;host explicitly grants whole-endpoint raw access. */ readonly endpointAccess: true;
    /** pin(default) rejects selected config changes;follow returns each reading with its observed configuration. */ readonly configurationPolicy?: 'pin' | 'follow';
    /** Awaited per requested reading;no background drain/prefetch. Throw/rejection closes the source. */ readonly onObservation?: (reading: HaplyObservation<F>, context: {
        readonly signal: AbortSignal;
    }) => void | Promise<void>;
}
export interface HaplyEventsOptions extends HaplyConnectionLimits {
    /** Explicit corresponding HTTP service root;events have a separate socket port. Same hostname/TLS is required. */ readonly serviceUrl: string;
    /** This channel reports other devices/sessions;not a per-user event filter. */ readonly serviceWideAccess: true;
    /** Fixed queue excluding one consumer-held event;default32,max4096. */ readonly maxQueuedEvents?: number;
    /** Original UTF8 queue bytes excluding one consumer-held event;default1MiB,max32MiB. */ readonly maxQueuedEventBytes?: number;
    readonly onObservation?: (event: HaplyEvent, context: {
        readonly signal: AbortSignal;
    }) => void | Promise<void>;
}
export interface HaplyCloseResult {
    readonly forced: boolean;
    readonly transportClosed: boolean;
    readonly reason: HaplyErrorCode;
    readonly outputDispatched: false;
}
export interface HaplyConnectionStatus {
    readonly closed: boolean;
    readonly received: number;
    readonly delivered: number;
    readonly probes: number;
    readonly queued: number;
    readonly queuedWireBytes: number;
    readonly busy: boolean;
    readonly lastFailure: HaplyErrorCode | null;
    readonly cleanup: HaplyCloseResult | null;
}
export interface HaplyMonitoringProfile<F extends HaplyFamily> {
    readonly protocol: 'haply-inverse-3.5';
    readonly mode: 'monitoring';
    readonly endpoint: string;
    readonly selection: {
        readonly family: F;
        readonly deviceId: string;
    };
    readonly sessionId: number;
    readonly service: HaplyHttpVersionResponse;
    readonly configuration: Readonly<Record<string, HaplyJson>>;
    readonly configurationPolicy: 'pin' | 'follow';
    readonly rawScope: 'whole-endpoint';
}
export interface HaplyMonitoringConnection<F extends HaplyFamily = HaplyFamily> {
    readonly closed: boolean;
    readonly closedPromise: Promise<HaplyCloseResult>;
    read(signal?: AbortSignal): Promise<HaplyObservation<F>>;
    close(): Promise<HaplyCloseResult>;
    status(): HaplyConnectionStatus;
    profile(): HaplyMonitoringProfile<F>;
    readonly api: {
        readonly inventory: HaplyFrame<'inventory'>;
        readonly versionRaw: HaplyRawMessage;
        readonly lastCloseResult: HaplyCloseResult | null;
    };
}
export interface HaplyEventsConnection {
    readonly closed: boolean;
    readonly closedPromise: Promise<HaplyCloseResult>;
    read(signal?: AbortSignal): Promise<HaplyEvent>;
    close(): Promise<HaplyCloseResult>;
    status(): HaplyConnectionStatus;
    profile(): Readonly<{
        protocol: 'haply-inverse-3.5';
        mode: 'service-events';
        endpoint: string;
        serviceEndpoint: string;
        service: HaplyHttpVersionResponse;
        rawScope: 'service-wide';
    }>;
    readonly api: {
        readonly versionRaw: HaplyRawMessage;
        readonly lastCloseResult: HaplyCloseResult | null;
    };
}
