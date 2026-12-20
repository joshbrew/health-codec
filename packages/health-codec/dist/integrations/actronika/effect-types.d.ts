import type { ActronikaSdkApi, ActronikaEffectProperties } from './types.js';
import type { ActronikaConnection, ActronikaNativeClose } from './device-types.js';
/** Synchronous native tools supplied by an owned host. A blocking SDK belongs in that host's worker/process.
 * This type performs no FFI, SDK loading, pointer conversion or automatic discovery.
 */
export type ActronikaEffectSdk = Pick<ActronikaSdkApi, 'ski_playEffect' | 'ski_stopEffect' | 'ski_effectState' | 'ski_connectionStatus' | 'ski_getSkineticSerialNumber' | 'ski_getSkineticType'>;
export interface ActronikaEffectOptions<S extends ActronikaEffectSdk, C extends ActronikaConnection> {
    readonly sdk: S;
    /** Already verified selected native connection. Its instance must be exclusively controlled while this controller owns it. */
    readonly connection: C;
    /** Actual native acquisition lifetime. Abort it on loss and before releasing/replacing the native instance. */
    readonly signal: AbortSignal;
    /** Positive finite seconds,default30,max300. Also checks the eventual float32 duration against this limit. */
    readonly maxDurationSeconds?: number;
    /** Simultaneous owned effects,default4,max32. No unbounded command/history queue. */
    readonly maxEffects?: number;
}
export interface ActronikaFiniteEffectRequest {
    /** Explicit SDK pattern ID loaded by the application's native tools;no pattern loading or SPN parsing is implicit. */
    readonly patternId: number;
    /** All18 fields are required. maxDuration must be positive and bounded;repeatCount0 is allowed within that cap.
     * The source shape is copied unchanged. Commands reject unknown fields,nonfinite/float32-overflow values and invalid ranges.
     */
    readonly properties: ActronikaEffectProperties;
    readonly signal?: AbortSignal;
}
export type ActronikaEffectFailure = 'input' | 'closed' | 'aborted' | 'busy' | 'identity' | 'source' | 'sdk' | 'ownership';
export interface ActronikaEffectScope {
    readonly sourceId: string;
    readonly sessionId: string;
    readonly instanceId: number;
    readonly serialNumber: number;
    readonly outputType: 1 | 2 | 3;
}
export type ActronikaEffectStopReason = 'manual' | 'deadline' | 'aborted' | 'close' | 'source';
export interface ActronikaEffectStopReceipt extends ActronikaEffectScope {
    readonly patternId: number;
    readonly effectId: number;
    readonly reason: ActronikaEffectStopReason;
    /** No fade is introduced by the finite controller. The native API remains available for specialized controls. */
    readonly requestedFadeSeconds: 0;
    readonly status: 'sdk-reported-stopped' | 'unconfirmed';
    readonly forced: boolean;
    readonly physicalStopConfirmed: false;
    /** Original signed native results,or null if identity/lifetime/source failure prevented a reliable call. */
    readonly native: {
        readonly stopStatus: number | null;
        readonly state: number | null;
    };
    readonly raw: {
        readonly properties: ActronikaEffectProperties;
    };
}
export interface ActronikaFiniteEffect extends ActronikaEffectScope {
    readonly patternId: number;
    /** Positive native ID returned by ski_playEffect. A stale handle never sends stop to a later effect with a reused ID. */
    readonly effectId: number;
    readonly properties: ActronikaEffectProperties;
    /** Resolves once on stop,deadline,cancellation,source loss or controller close;does not certify physical cessation. */
    readonly done: Promise<ActronikaEffectStopReceipt>;
    stop(): ActronikaEffectStopReceipt;
}
export interface ActronikaEffectsClose extends ActronikaEffectScope {
    readonly forced: boolean;
    /** Only effects pending at close are listed. No implicit completed-effect history is retained. */
    readonly effects: readonly ActronikaEffectStopReceipt[];
    readonly physicalStopConfirmed: false;
}
export interface ActronikaEffectController<S extends ActronikaEffectSdk, C extends ActronikaConnection> {
    readonly api: S;
    readonly connection: C;
    readonly closed: boolean;
    readonly activeEffects: number;
    readonly lastFailure: ActronikaEffectFailure | undefined;
    readonly lastCloseResult: ActronikaEffectsClose | undefined;
    /** Construction is inert. play validates before I/O,checks current native serial/model/connection and starts one finite effect.
     * Bypassing the controller through api,other wrappers or processes invalidates its exclusive ownership guarantees.
     */
    play(request: ActronikaFiniteEffectRequest): ActronikaFiniteEffect;
    /** Idempotent. Attempts every owned effect independently;one failure does not skip the remaining stops. */
    close(): ActronikaEffectsClose;
    /** After close,an independently checked native cleanup receipt can release quarantined in-process ownership.
     * It must report this exact source/session/instance/serial/transport and all release flags. No SDK call is made here.
     */
    releaseAfterNativeClose(receipt: ActronikaNativeClose): void;
}
