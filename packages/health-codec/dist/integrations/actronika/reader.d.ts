import type { ActronikaDecodeOptions, ActronikaRecord, ActronikaRecordName } from './types.js';
export declare class ActronikaRecordError extends Error {
    readonly code: 'input' | 'format' | 'capacity';
    constructor(code: 'input' | 'format' | 'capacity');
}
export declare function actronikaDecodeLimits(options: ActronikaDecodeOptions): {
    maxBytes: number;
    maxValues: number;
    maxDepth: number;
    maxArray: number;
};
/** Internal validation of an already owned subtree;no second callback/profile copy. */
export declare function checkedActronikaValue<K extends ActronikaRecordName>(type: K, value: unknown): ActronikaRecord<K>['data'];
/** Validate a copied SDK/wrapper DTO,not a native pointer,SPN pattern,hardware packet or playback command.
 * One bounded snapshot retains unknown fields,native enum/status values,nullable interop strings and float32-origin values.
 * No range clamp,rounding,default insertion,pairing,SDK initialization,logger or actuator output occurs.
 */
export declare function decodeActronikaRecord<K extends ActronikaRecordName>(type: K, input: unknown, options?: ActronikaDecodeOptions): ActronikaRecord<K>;
