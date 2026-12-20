import { type NeuroelectricsInput, type NeuroelectricsLayout, type NeuroelectricsReadOptions, type NeuroelectricsBatch, type NeuroelectricsEeg, type NeuroelectricsMotion, type NeuroelectricsEvents } from "./types.js";
/** Snapshots configuration and reparses supplied companion text; caller-owned metadata objects never bypass validation. */
export declare function validateNeuroelectricsLayout(input: NeuroelectricsLayout): NeuroelectricsLayout;
/** Demand-driven ASCII TSV import, O(one source chunk + one bounded batch). Invalid rows are never skipped.
 * Explicit EEG/[XYZ]/[AddSensor]/marker/Unix-ms layout; owned Float64 columns preserve integer/decimal precision.
 * Safe integer timestamps/markers are retained, including repeated/regressing source clocks and held trigger levels.
 * Gzip, NEDF, SDEEG and live NIC TCP are distinct, unimplemented source formats. */
export declare function readNeuroelectricsEasy(input: NeuroelectricsInput, config: NeuroelectricsLayout, options?: NeuroelectricsReadOptions): AsyncGenerator<NeuroelectricsBatch>;
/** Zero-copy projection of an owned parser batch. No referencing, filtering, unit conversion or interpolation. */
export declare function neuroelectricsEeg(batch: NeuroelectricsBatch): NeuroelectricsEeg;
/** Undefined when motion was not explicitly selected; acquisition-rate metadata does not change EEG-aligned row timing. */
export declare function neuroelectricsMotion(batch: NeuroelectricsBatch): NeuroelectricsMotion | undefined;
/** Every nonzero native marker becomes one canonical event, including held values, negatives and packet-loss/stimulation markers. No clinical interpretation or edge detection. */
export declare function neuroelectricsEvents(batch: NeuroelectricsBatch): NeuroelectricsEvents;
