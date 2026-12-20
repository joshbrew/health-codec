import type { MetaHapticsRenderOptions, MetaHapticClip, MetaHapticsAcf } from "./types.js";
/** Pull-based DSP, usable in Window, dedicated browser workers and Node workers.
 * No platform/native SDK is loaded, no clock/timer is started, and no actuator is touched.
 * Uses float32 oscillator arithmetic and integer sample positions; output is the UNCLIPPED sum.
 * The host must explicitly choose a compatible output route and clipping/gain policy. */
export declare class MetaHapticsRenderer {
    #private;
    readonly clip: MetaHapticClip;
    readonly acf: MetaHapticsAcf;
    readonly mode: "pcm" | "amplitude";
    readonly sampleRate: number;
    readonly durationSamples: number;
    constructor(options: MetaHapticsRenderOptions);
    get positionSamples(): number;
    get done(): boolean;
    get closed(): boolean;
    /** Restart at sample zero. No automatic repeat or output. Throws after close. */
    reset(): void;
    /** Idempotent local cleanup; never sends a hardware stop because this object owns only DSP. */
    close(): void;
    /** Fill at most 65536 caller-owned float32 samples, returning the number written (0 at EOF).
     * Unwritten cells are unchanged. No sample-loop allocations; block size cannot alter the clock.
     * Duplicate or sub-sample events are applied in source order, with last retrigger winning.
     * No transient tail is added beyond the amplitude envelope. Output can exceed +/-1.
     * Transfer a separate buffer to downstream workers; this object never retains the target. */
    renderInto(target: Float32Array, offset?: number, count?: number): number;
}
/** Minimal render setup; use in your existing output callback/worker rather than an idle polling loop. */
export declare function createMetaHapticsRenderer(options: MetaHapticsRenderOptions): MetaHapticsRenderer;
