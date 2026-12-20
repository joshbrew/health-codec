import type { MetaHapticsRenderer } from "./renderer.js";
import type { OpenXrPcmConnection, OpenXrPcmSubmitted } from "./openxr-types.js";
export interface OpenXrPcmPumpOptions {
    readonly bufferSamples?: number;
    /** Explicit policy for native unclipped mix. Reject leaves output untouched; clip limits each sample. */
    readonly rangePolicy: "reject" | "clip";
}
/** Bounded demand helper. Call tick from your application's output/update callback, never a busy loop.
 * Partial/zero consumption retains exactly the unsent tail; no new DSP work occurs until it is accepted.
 * This pump owns renderer progression, not the connection. Do not interleave independent submissions.
 * Backend/renderer rates must match; host rate changes require an explicit fresh renderer/pump. */
export declare function createOpenXrPcmPump(connection: OpenXrPcmConnection, renderer: MetaHapticsRenderer, options: OpenXrPcmPumpOptions): Promise<Readonly<{
    readonly done: boolean;
    readonly pendingSamples: number;
    /** Local terminal close. Explicitly stop/close the connection to cancel already accepted output. */
    close(): void;
    tick(signal?: AbortSignal): Promise<OpenXrPcmSubmitted | null>;
}>>;
