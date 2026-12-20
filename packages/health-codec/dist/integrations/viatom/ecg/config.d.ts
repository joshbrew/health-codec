import type { SourceIdentity } from "../../../core/index.js";
import { type ViatomFrame } from "../types.js";
import type { ViatomEcgFamily } from "./types.js";
import type { ViatomMonitorFamily } from "./monitor-types.js";
interface ConfigBase<F extends ViatomEcgFamily> {
    readonly family: F;
    readonly flagsRaw: number;
    /** Bits other than the documented low switch bit; preserved without new meanings. */
    readonly unknownFlags: number;
    readonly raw: Uint8Array;
}
export interface ViatomEr1Config extends ConfigBase<"er1"> {
    readonly vibration: boolean;
    /** Only the exact three-byte source edition carries thresholds. Other editions are not defaulted to zero. */
    readonly thresholdsPresent: boolean;
    readonly threshold1: number | null;
    readonly threshold2: number | null;
    /** Native threshold units are not established by the public source. */
    readonly thresholdUnit: null;
    readonly layout: "switch-only" | "thresholds3" | "unrecognized-extension";
    /** Uninterpreted bytes on other length editions; empty for the selected1/3-byte layouts. */
    readonly extension: Uint8Array;
}
export interface ViatomEr2Config extends ConfigBase<"er2"> {
    readonly soundOn: boolean;
    /** Only exact five-byte source edition contains the motion/vector settings. */
    readonly motionSettingsPresent: boolean;
    /** Signed Java-byte projection at1, not an inferred physical vector. */
    readonly vector: number | null;
    /** Signed Java-byte projection at2, no fabricated unit or cadence. */
    readonly motionCount: number | null;
    /** Unsigned LE16 at3..4; source unit is unestablished. */
    readonly motionWindows: number | null;
    readonly layout: "switch-only" | "motion5" | "unrecognized-extension";
    readonly extension: Uint8Array;
}
export interface ViatomMonitorConfig<F extends ViatomMonitorFamily = ViatomMonitorFamily> extends ConfigBase<F> {
    /** SDK's low-bit lead/branding convention flag, not regulatory approval or clinical certification. */
    readonly isEuroStandard: boolean;
    /** Raw unsigned logo selection at1. No undocumented logo-name mapping. */
    readonly logo: number;
    /** All bytes after the two documented fields, including the SDK's18 reserved bytes when present. */
    readonly reserved: Uint8Array;
}
export type ViatomEcgConfig<F extends ViatomEcgFamily = ViatomEcgFamily> = F extends "er1" ? ViatomEr1Config : F extends "er2" ? ViatomEr2Config : ViatomMonitorConfig<Extract<F, ViatomMonitorFamily>>;
/** Original native frame with family-specific typed data; existing payload/raw/status/counter stay unedited. */
export type ViatomEcgConfigFrame<F extends ViatomEcgFamily = ViatomEcgFamily> = ViatomFrame & {
    readonly family: F;
    readonly data: ViatomEcgConfig<F>;
    readonly source: SourceIdentity;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
};
export interface ViatomMonitorMode<F extends ViatomMonitorFamily = ViatomMonitorFamily> {
    readonly family: F;
    /** Native unsigned little-endian1..4-byte code; unknown values stay numeric. */
    readonly mode: number;
    readonly documentedMode: "monitoring" | "surgical" | "st" | null;
    /** Source-described device filter setting only; no host filtering is applied. */
    readonly documentedPassbandHz: readonly [number, number] | null;
    readonly raw: Uint8Array;
}
export type ViatomMonitorModeReading<F extends ViatomMonitorFamily = ViatomMonitorFamily> = Omit<ViatomMonitorMode<F>, "raw"> & {
    readonly raw: ViatomFrame;
    readonly source: SourceIdentity;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
};
/** Reviewed SDK1.3.9 configurations only. Snapshot once,retain unknown flags/editions,never synthesize SDK default settings. */
export declare function decodeViatomEcgConfig<const F extends ViatomEcgFamily>(family: F, input: Uint8Array, maxBytes?: number): ViatomEcgConfig<F>;
/** Separate command00 filter-mode reply for modern ER3/Lepod,not command09 branding configuration. */
export declare function decodeViatomMonitorMode<const F extends ViatomMonitorFamily>(family: F, input: Uint8Array): ViatomMonitorMode<F>;
export {};
