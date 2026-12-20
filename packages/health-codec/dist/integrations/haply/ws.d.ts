import type { HaplyDecodeOptions, HaplyFrameKind, HaplyFrame, HaplyEvent, HaplyProbeSelection, HaplyWsClientCommandPayload } from './types.js';
/** Decode one complete 3.5 frame. Explicit role avoids guessing inventory from an optional config field.
 * Native coordinates,unresolved joint-angle units,unknown fields and raw bytes remain unchanged.
 * A state response is not evidence of command acceptance or physical force/stop.
 */
export declare function decodeHaplyFrame<const K extends HaplyFrameKind>(input: string | Uint8Array, options: HaplyDecodeOptions & {
    readonly kind: K;
}): HaplyFrame<K>;
/** Read-only service-wide event envelope;future names/categories/levels and all native data survive. */
export declare function decodeHaplyEvent(input: string | Uint8Array, options?: HaplyDecodeOptions): HaplyEvent;
/** Build a monitoring-only 3.5 trigger for an exact device. No discovery,force,configuration or I/O. */
export declare function haplyProbe(selection: HaplyProbeSelection): HaplyWsClientCommandPayload;
/** Pure native command encoder. Known keys are strict to catch service-silenced typos.
 * Does not infer force limits,modes,units,servo cadence,ownership,expiry or stop acknowledgement.
 * The caller's authorized executor owns those policies. No command is sent here.
 */
export declare function encodeHaplyCommand(input: HaplyWsClientCommandPayload, options?: HaplyDecodeOptions): Uint8Array;
