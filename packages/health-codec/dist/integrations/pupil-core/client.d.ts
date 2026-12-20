import { type SourceIdentity } from '../../core/index.js';
import type { MessagePackValue } from '../../codecs/msgpack.js';
import { type PupilCoreTransport, type PupilCoreMessage, type PupilCoreRemoteMethods, type PupilCoreReply, type PupilCoreNotificationMap, type PupilCoreNotification } from './models.js';
export interface PupilCoreClientOptions {
    readonly openTransport: (signal: AbortSignal) => PupilCoreTransport | Promise<PupilCoreTransport>;
    /** Explicit host binding; Core does not expose an authenticated hardware ID through Pupil Remote. */ readonly source: SourceIdentity;
    readonly expectedVersion?: string;
    readonly authorize?: () => void | Promise<void>;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly maxMessageBytes?: number;
}
export interface PupilCoreReader {
    readonly closed: boolean; /** One pending pull; native payload/source clocks and owned multipart bytes retained. */
    read(): Promise<PupilCoreMessage>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export interface PupilCoreClient {
    readonly source: Readonly<SourceIdentity>;
    readonly version: string;
    readonly closed: boolean;
    call<K extends keyof PupilCoreRemoteMethods>(method: K, input: PupilCoreRemoteMethods[K]['input'], options?: {
        readonly signal?: AbortSignal;
    }): Promise<PupilCoreReply<PupilCoreRemoteMethods[K]['output']>>;
    /** REQ-REP multipart forwarding. Reply acknowledges receipt by Core,not plugin completion or recording persistence. */
    forward(topic: string, data: Readonly<Record<string, MessagePackValue>>, attachments?: readonly Uint8Array[], options?: {
        readonly signal?: AbortSignal;
    }): Promise<PupilCoreReply<string>>;
    notify<K extends keyof PupilCoreNotificationMap>(subject: K, fields: PupilCoreNotificationMap[K], options?: {
        readonly signal?: AbortSignal;
    }): Promise<PupilCoreReply<string>>;
    /** Explicit escape hatch for plugin-defined notification fields; no plugin is started automatically. */
    notifyRaw(notification: PupilCoreNotification, options?: {
        readonly signal?: AbortSignal;
    }): Promise<PupilCoreReply<string>>;
    /** Publishes an annotation reliably through Pupil Remote. Uses native Pupil Time seconds; no inferred wall-clock conversion. */
    annotate(input: {
        readonly label: string;
        readonly timestamp: number;
        readonly duration?: number;
        readonly fields?: Readonly<Record<string, MessagePackValue>>;
    }, options?: {
        readonly signal?: AbortSignal;
    }): Promise<PupilCoreReply<string>>;
    /** Optional direct PUB for high-rate custom messages. Queued-unconfirmed; slow joiners/HWM/fast close may drop messages. */
    publish(topic: string, data: Readonly<Record<string, MessagePackValue>>, attachments?: readonly Uint8Array[], options?: {
        readonly signal?: AbortSignal;
    }): Promise<{
        readonly delivery: 'queued-unconfirmed';
    }>;
    openStream(prefixes: readonly string[], options?: {
        readonly signal?: AbortSignal;
    }): Promise<PupilCoreReader>;
    subscribe(prefixes: readonly string[], options?: {
        readonly signal?: AbortSignal;
    }): AsyncGenerator<PupilCoreMessage>;
    /** Stops owned streams/transports only; global recording/calibration may continue. */ close(): Promise<{
        readonly forced: boolean;
    }>;
}
export declare function connectPupilCore(input: PupilCoreClientOptions): Promise<PupilCoreClient>;
