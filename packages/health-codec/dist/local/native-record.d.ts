/** Shared internal owned-data boundary. Each integration validates its own limits/schema and supplies its diagnostic error factory. */
export interface NativeRecordLimits {
    readonly maxBytes: number;
    readonly maxValues: number;
    readonly maxDepth: number;
    readonly maxArray: number;
}
export declare function snapshotNativeRecord(input: unknown, limits: NativeRecordLimits, fail: (code: 'format' | 'capacity') => never): {
    value: unknown;
    bytes: number;
    values: number;
};
