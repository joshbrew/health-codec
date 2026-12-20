import type { SourceIdentity } from "../../core/index.js";
import { type RealSenseSelection, type RealSenseDescriptor, type RealSenseBatch } from "./types.js";
export declare const realSensePixelBytes: Readonly<{
    z16: 2;
    y8: 1;
    y16: 2;
    rgb8: 3;
    bgr8: 3;
    rgba8: 4;
    bgra8: 4;
}>;
export declare function realSenseObject(v: unknown, keys?: readonly string[]): Record<string, unknown>;
export declare function realSenseArray(v: unknown, max: number): unknown[];
export declare function realSenseInteger(v: unknown, min?: number, max?: number): number;
export declare function realSenseText(v: unknown, max?: number): string;
export declare function realSenseSource(v: unknown): Readonly<SourceIdentity>;
export declare function realSenseSelection(v: unknown): RealSenseSelection;
export declare function realSenseSelections(v: unknown): readonly RealSenseSelection[];
/** Header validation with borrowed immutable byte ownership:no multi-megabyte common-layer copy.
 * Injected producers must supply fresh nonrecycled owned Uint8Arrays;Node wire buffers already meet this contract.
 * Bounds include backing buffers,not just small views. No SharedArrayBuffer/accessor/sparse payloads.
 */
export declare function validateRealSenseBatch(value: unknown, owner: SourceIdentity, profiles: readonly RealSenseSelection[], maxBytes?: number): RealSenseBatch;
/** Selected initial SDK profiles/calibration;all arrays are validated without filling unavailable calibration. */
export declare function validateRealSenseDescriptor(value: unknown, serial: string, selected: readonly RealSenseSelection[]): RealSenseDescriptor;
