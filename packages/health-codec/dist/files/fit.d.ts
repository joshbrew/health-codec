/** Independent FIT wire reader. No vendor SDK, generated profile, transport or uploads. */
export type FitValue = number | bigint | string | Uint8Array | null | readonly (number | bigint | null)[];
export interface FitFieldDefinition {
    readonly number: number;
    readonly size: number;
    readonly baseType: number;
}
export interface FitDeveloperDefinition {
    readonly number: number;
    readonly size: number;
    readonly developerIndex: number;
}
export interface FitField extends FitFieldDefinition {
    readonly raw: Uint8Array;
    readonly value: FitValue;
    readonly encoding: 'typed' | 'unknown' | 'invalid-utf8';
}
export interface FitDeveloperField extends FitDeveloperDefinition {
    readonly raw: Uint8Array;
    readonly decoded?: FitField;
    /** Original field_description values keyed by field number. No inferred scale/units. */
    readonly description?: Readonly<Record<number, FitValue>>;
}
interface FitLocation {
    readonly fileIndex: number;
    readonly offset: number;
}
export interface FitHeader extends FitLocation {
    readonly kind: 'header';
    readonly headerSize: number;
    readonly protocolVersion: number;
    readonly profileVersion: number;
    readonly dataSize: number;
    readonly raw: Uint8Array;
    readonly headerCrc: 'absent' | 'omitted' | 'valid';
}
export interface FitDefinition extends FitLocation {
    readonly kind: 'definition';
    readonly localMessage: number;
    readonly globalMessage: number;
    readonly littleEndian: boolean;
    readonly fields: readonly FitFieldDefinition[];
    readonly developerFields: readonly FitDeveloperDefinition[];
    readonly raw: Uint8Array;
}
export interface FitMessage extends FitLocation {
    readonly kind: 'message';
    readonly localMessage: number;
    readonly globalMessage: number;
    readonly headerByte: number;
    readonly fields: readonly FitField[];
    readonly developerFields: readonly FitDeveloperField[];
    /** FIT epoch seconds. Never interpreted as milliseconds or local time. */
    readonly timestamp?: number;
    readonly timestampSource?: 'field' | 'compressed';
}
export interface FitEnd extends FitLocation {
    readonly kind: 'end';
    readonly crc: number;
    readonly records: number;
}
export type FitEvent = FitHeader | FitDefinition | FitMessage | FitEnd;
export interface FitReadOptions {
    /** Total input snapshot budget, default 16 MiB. */
    maxBytes?: number;
    /** Definition plus data messages across all chained files, default 250,000. */
    maxRecords?: number;
    /** Default 32. Each file has independent definitions, developer metadata and clock state. */
    maxFiles?: number;
    /** Unique developer field descriptions per chained file, default 1,024. */
    maxDeveloperFields?: number;
    signal?: AbortSignal;
}
export declare class FitError extends Error {
    readonly code: 'input' | 'limit' | 'header' | 'crc' | 'truncated' | 'definition' | 'timestamp' | 'aborted';
    readonly offset: number;
    constructor(code: 'input' | 'limit' | 'header' | 'crc' | 'truncated' | 'definition' | 'timestamp' | 'aborted', offset: number);
}
/** CRC-16/ARC (FIT), initial zero; operates on the supplied view only. */
export declare function fitCrc(bytes: Uint8Array): number;
/**
 * Snapshot at call time, validate every chained header/CRC before returning an iterator.
 * Record validation is lazy: commit imported records only after exhausting the iterator.
 * Memory stays bounded when the consumer does not retain every event. Run large imports in a worker.
 */
export declare function readFit(input: Uint8Array, options?: FitReadOptions): IterableIterator<FitEvent>;
export {};
