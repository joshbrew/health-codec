import type { SourceIdentity } from "../../../core/index.js";
import { ViatomError, type ViatomFrame } from "../types.js";
import { viatomBytes, viatomBound } from "../codec.js";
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
export interface ViatomMonitorConfig<
  F extends ViatomMonitorFamily = ViatomMonitorFamily,
> extends ConfigBase<F> {
  /** SDK's low-bit lead/branding convention flag, not regulatory approval or clinical certification. */
  readonly isEuroStandard: boolean;
  /** Raw unsigned logo selection at1. No undocumented logo-name mapping. */
  readonly logo: number;
  /** All bytes after the two documented fields, including the SDK's18 reserved bytes when present. */
  readonly reserved: Uint8Array;
}
export type ViatomEcgConfig<F extends ViatomEcgFamily = ViatomEcgFamily> =
  F extends "er1"
    ? ViatomEr1Config
    : F extends "er2"
      ? ViatomEr2Config
      : ViatomMonitorConfig<Extract<F, ViatomMonitorFamily>>;
/** Original native frame with family-specific typed data; existing payload/raw/status/counter stay unedited. */
export type ViatomEcgConfigFrame<F extends ViatomEcgFamily = ViatomEcgFamily> =
  ViatomFrame & {
    readonly family: F;
    readonly data: ViatomEcgConfig<F>;
    readonly source: SourceIdentity;
    readonly clock: { readonly kind: "utc-ms"; readonly timeMs: number };
    readonly clockBasis: "host-receipt";
  };
export interface ViatomMonitorMode<
  F extends ViatomMonitorFamily = ViatomMonitorFamily,
> {
  readonly family: F;
  /** Native unsigned little-endian1..4-byte code; unknown values stay numeric. */
  readonly mode: number;
  readonly documentedMode: "monitoring" | "surgical" | "st" | null;
  /** Source-described device filter setting only; no host filtering is applied. */
  readonly documentedPassbandHz: readonly [number, number] | null;
  readonly raw: Uint8Array;
}
export type ViatomMonitorModeReading<
  F extends ViatomMonitorFamily = ViatomMonitorFamily,
> = Omit<ViatomMonitorMode<F>, "raw"> & {
  readonly raw: ViatomFrame;
  readonly source: SourceIdentity;
  readonly clock: { readonly kind: "utc-ms"; readonly timeMs: number };
  readonly clockBasis: "host-receipt";
};
/** Reviewed SDK1.3.9 configurations only. Snapshot once,retain unknown flags/editions,never synthesize SDK default settings. */
export function decodeViatomEcgConfig<const F extends ViatomEcgFamily>(
  family: F,
  input: Uint8Array,
  maxBytes?: number,
): ViatomEcgConfig<F>;
export function decodeViatomEcgConfig(
  family: ViatomEcgFamily,
  input: Uint8Array,
  maxBytes = 8192,
): ViatomEr1Config | ViatomEr2Config | ViatomMonitorConfig {
  if (!["er1", "er2", "er3", "lepod"].includes(family))
    throw new ViatomError("input");
  const raw = viatomBytes(input, 0, viatomBound(maxBytes, 1, 65535)),
    monitor = family === "er3" || family === "lepod";
  if (raw.length < (monitor ? 2 : 1)) throw new ViatomError("format");
  const base = { family, flagsRaw: raw[0], unknownFlags: raw[0] & 254, raw };
  if (family === "er1") {
    const present = raw.length === 3;
    return {
      ...base,
      family,
      vibration: !!(raw[0] & 1),
      thresholdsPresent: present,
      threshold1: present ? raw[1] : null,
      threshold2: present ? raw[2] : null,
      thresholdUnit: null,
      layout: present
        ? "thresholds3"
        : raw.length === 1
          ? "switch-only"
          : "unrecognized-extension",
      extension:
        present || raw.length === 1
          ? raw.subarray(raw.length)
          : raw.subarray(1),
    };
  }
  if (family === "er2") {
    const present = raw.length === 5;
    return {
      ...base,
      family,
      soundOn: !!(raw[0] & 1),
      motionSettingsPresent: present,
      vector: present ? (raw[1] << 24) >> 24 : null,
      motionCount: present ? (raw[2] << 24) >> 24 : null,
      motionWindows: present
        ? new DataView(raw.buffer, raw.byteOffset, raw.byteLength).getUint16(
            3,
            true,
          )
        : null,
      layout: present
        ? "motion5"
        : raw.length === 1
          ? "switch-only"
          : "unrecognized-extension",
      extension:
        present || raw.length === 1
          ? raw.subarray(raw.length)
          : raw.subarray(1),
    };
  }
  return {
    ...base,
    family,
    isEuroStandard: !!(raw[0] & 1),
    logo: raw[1],
    reserved: raw.subarray(2),
  };
}
/** Separate command00 filter-mode reply for modern ER3/Lepod,not command09 branding configuration. */
export function decodeViatomMonitorMode<const F extends ViatomMonitorFamily>(
  family: F,
  input: Uint8Array,
): ViatomMonitorMode<F> {
  if (!["er3", "lepod"].includes(family)) throw new ViatomError("input");
  const raw = viatomBytes(input, 0, 4);
  if (raw.length < 1) throw new ViatomError("format");
  let mode = 0;
  for (let i = 0; i < raw.length; i++) mode += raw[i] * 2 ** (8 * i);
  return {
    family,
    mode,
    documentedMode:
      mode === 0
        ? "monitoring"
        : mode === 1
          ? "surgical"
          : mode === 2
            ? "st"
            : null,
    documentedPassbandHz:
      mode === 0
        ? [0.5, 40]
        : mode === 1
          ? [1, 20]
          : mode === 2
            ? [0.05, 40]
            : null,
    raw,
  };
}
