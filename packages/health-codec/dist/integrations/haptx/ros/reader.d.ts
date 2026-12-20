import type { HaptxRosDecodeOptions, HaptxRosRecord, HaptxRosRecordName } from "./types.js";
export declare class HaptxRosError extends Error {
    readonly code: "input" | "format" | "capacity";
    constructor(code: "input" | "format" | "capacity");
}
/** Internal bounds resolver;validates configuration without allocating a source snapshot. */
export declare function haptxRosDecodeLimits(options: HaptxRosDecodeOptions): {
    maxBytes: number;
    maxValues: number;
    maxDepth: number;
    maxArray: number;
};
/** Internal single-pass snapshot shared with the passive host envelope reader. */
export declare function snapshotHaptxRosInput(input: unknown, options: HaptxRosDecodeOptions): {
    value: unknown;
    bytes: number;
    values: number;
};
/** Internal validation of an already owned snapshot;does not copy or normalize it again. */
export declare function checkedHaptxRosValue<K extends HaptxRosRecordName>(type: K, value: unknown): HaptxRosRecord<K>["data"];
/** Validate an already decoded ROS2 DTO in one bounded owned snapshot. No SDK,ROS runtime,network,publisher or timer is created.
 * FullHandState uses required empty nested arrays for unused components. Unknown fields remain on data/raw;raw float64 values
 * are not clamped,normalized or treated as actuator commands. Typed arrays are copied but remain mutable views.
 */
export declare function decodeHaptxRosRecord<K extends HaptxRosRecordName>(type: K, input: unknown, options?: HaptxRosDecodeOptions): HaptxRosRecord<K>;
