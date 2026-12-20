import type { AranetHistoryParameter, AranetHistoryValue } from './history-types.js';
import { type AranetHistorySession } from './history.js';
export type AranetNotificationParameter = AranetHistoryParameter<'aranet4' | 'aranet2'>;
export interface AranetNotificationFrame<P extends AranetNotificationParameter = AranetNotificationParameter> {
    readonly protocol: 'v1';
    readonly parameter: P;
    readonly header: {
        readonly parameterCode: number;
        readonly startIndex: number;
        readonly count: number;
    };
    readonly values: readonly AranetHistoryValue<P>[];
    readonly raw: Uint8Array;
    readonly trailingBytes: Uint8Array;
}
export interface AranetLogMetadata {
    readonly totalReadings: number;
    readonly intervalSeconds: number;
    readonly ageSeconds: number;
    readonly raw: {
        readonly totalReadings: Uint8Array;
        readonly interval: Uint8Array;
        readonly age: Uint8Array;
    };
}
export interface AranetNotificationPage<P extends AranetNotificationParameter = AranetNotificationParameter> {
    readonly protocol: 'v1';
    readonly parameter: P;
    readonly source: AranetHistorySession['source'];
    readonly receivedTimeMs: number;
    readonly startIndex: number;
    readonly count: number;
    readonly done: boolean;
    readonly values: readonly AranetHistoryValue<P>[];
    /** Original notification frames;metadata comes from separate characteristic reads,never a synthesized v2 header. */
    readonly frames: readonly AranetNotificationFrame<P>[];
    readonly metadata: AranetLogMetadata;
}
export interface AranetNotificationOptions {
    readonly startIndex?: number;
    readonly endIndex?: number;
    readonly maxRecords?: number;
    readonly maxPackets?: number;
    readonly maxBytes?: number;
    /** Default16,maximum64 requested samples per native notification burst. Unsubscribed before yielding. */
    readonly windowRecords?: number;
    /** Callback-only producer cannot await consumers;overflow closes visibly. Defaults32 packets/8192 bytes. */
    readonly maxBufferedPackets?: number;
    readonly maxBufferedBytes?: number;
    readonly timeoutMs?: number;
    readonly signal?: AbortSignal;
}
/** Native v1 notification command0x82,param,zero16,start16,end16. Both indices are one-based,inclusive. */
export declare function aranetNotificationCommand(parameter: AranetNotificationParameter, startIndex: number, endIndex: number): Uint8Array;
/** Native4-byte notification header;no invented total/interval/age fields. Declared samples only;tail stays raw. */
export declare function decodeAranetNotification<P extends AranetNotificationParameter>(parameter: P, input: Uint8Array): AranetNotificationFrame<P>;
export interface AranetNotificationSession extends Omit<AranetHistorySession, 'read'> {
    readonly enabled: boolean;
    metadata(): Promise<AranetLogMetadata>;
    subscribe(receive: (raw: Uint8Array) => void): Promise<void>;
    unsubscribe(): Promise<void>;
}
/** Read one bounded notification burst fully and unsubscribe before yielding;no background listener/queue/timer while paused.
 * Request-before-subscribe order follows both pinned primary references. No guessed notification stop command is sent.
 */
export declare function streamAranetNotifications<P extends AranetNotificationParameter>(s: AranetNotificationSession, parameter: P, input?: AranetNotificationOptions): AsyncGenerator<AranetNotificationPage<P>>;
