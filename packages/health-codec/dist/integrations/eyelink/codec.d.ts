import type { SourceIdentity } from "../../core/index.js";
import { type EyeLinkBatch, type EyeLinkProfile } from "./types.js";
export declare const eyeLinkMissingData = -32768;
export declare const eyeLinkClock: Readonly<{
    readonly unit: "ms";
    readonly epoch: null;
    readonly domain: "eyelink-tracker";
}>;
/** Owner identity snapshot; no patient or device association is derived from sensor bytes. */
export declare function eyeLinkSource(v: unknown): Readonly<SourceIdentity>;
/** Strict, bounded snapshot of admitted getter results. Preserves NaN/Infinity/-0 and missing sentinels.
 * Unknown record kinds/fields fail explicitly; new SDK fields require an intentional schema extension.
 * Bounds:1..64 records;head-data64 numbers;button lists8;message4096 UTF-16 units.
 */
export declare function snapshotEyeLinkBatch(value: unknown, owner: SourceIdentity): EyeLinkBatch;
export declare function snapshotEyeLinkProfile(value: unknown, address: string): EyeLinkProfile;
