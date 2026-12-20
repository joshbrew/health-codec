import type { TeslasuitDecodeOptions, TeslasuitRecord, TeslasuitRecordName } from './types.js';
export declare class TeslasuitRecordError extends Error {
    readonly code: 'input' | 'format' | 'capacity';
    constructor(code: 'input' | 'format' | 'capacity');
}
export declare function teslasuitDecodeLimits(input: TeslasuitDecodeOptions): {
    maxBytes: number;
    maxValues: number;
    maxDepth: number;
    maxArray: number;
};
/** Internal validation of an already owned subtree;callback payloads are not recopied. */
export declare function checkedTeslasuitValue<K extends TeslasuitRecordName>(type: K, value: unknown): TeslasuitRecord<K>['data'];
/** Validate an already copied native named-field record,not a C pointer,ABI buffer,hardware packet or actuator command.
 * One owned bounded snapshot preserves unknown fields,IEEE values,exact uint64 bigint values and source component names.
 * No connection,calibration,filtering,physical-unit conversion,stimulation,force lock or native getter is performed.
 */
export declare function decodeTeslasuitRecord<K extends TeslasuitRecordName>(type: K, input: unknown, options?: TeslasuitDecodeOptions): TeslasuitRecord<K>;
export interface TeslasuitStatusClassification {
    /** Original signed or unsigned32-bit copied return value;not overwritten with a success boolean. */
    readonly raw: number;
    readonly bits: number;
    /** Published high-bit rule. Does not establish meaningful output memory,cleanup,physical effects or device readiness. */
    readonly succeeded: boolean;
}
/** Interpret the documented status high bit,including signed C int returns. No guessed numeric values for named status categories. */
export declare function teslasuitStatusBits(status: number): number;
/** Interpret the documented high bit while preserving the original signed/unsigned32-bit copied result.
 * Good-family status alone does not establish initialized output,readiness or cleanup.
 */
export declare function classifyTeslasuitStatus(status: number): TeslasuitStatusClassification;
