/** Report/count only. Sequence values are GLS sequence numbers or CGM session-relative minutes, selected by the service. No delete/calibration/therapy opcodes. */
export type RecordAccessQuery = {
    readonly mode: 'records' | 'count';
} & ({
    readonly operator?: 'all' | 'first' | 'last';
} | {
    readonly operator: 'less-or-equal' | 'greater-or-equal';
    readonly value: number;
} | {
    readonly operator: 'within';
    readonly minimum: number;
    readonly maximum: number;
});
export interface RecordAccessResponse {
    readonly opcode: 5 | 6;
    readonly operator: 0;
    readonly count?: number;
    readonly requestedOpcode?: number;
    readonly responseCode?: number;
}
export declare function encodeRecordAccessQuery(query: RecordAccessQuery): Uint8Array;
export declare function decodeRecordAccessResponse(data: DataView): RecordAccessResponse;
