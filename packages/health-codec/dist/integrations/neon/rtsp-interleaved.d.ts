export interface NeonRtspInterleavedOptions {
    /** Default1MiB,max8MiB retained input chunks,including consumed portions of a partially retained chunk. */ readonly maxBufferedBytes?: number;
    /** Default32KiB,max64KiB ASCII RTSP header,including terminator. Separate reusable header scratch. */ readonly maxHeaderBytes?: number;
    /** Default256KiB,max1MiB RTSP body. */ readonly maxBodyBytes?: number;
    /** Default65535,max65535 per RFC2326's16bit interleaved length. */ readonly maxPacketBytes?: number;
    /** Default1024,max65536 input chunks contributing to one incomplete record. */ readonly maxFragments?: number;
    /** Default256,max4096 records per push,so a single input cannot allocate an unbounded output list. */ readonly maxRecordsPerPush?: number;
}
export type NeonRtspInterleavedRecord = {
    readonly kind: "response";
    readonly status: number;
    readonly headers: Readonly<Record<string, string>>;
    readonly body: Uint8Array;
    readonly raw: Uint8Array;
} | {
    readonly kind: "interleaved";
    readonly channel: number;
    readonly bytes: Uint8Array;
    /** Exact dollar/channel/uint16BE header plus packet. */ readonly raw: Uint8Array;
};
export interface NeonRtspInterleavedDecoder {
    readonly closed: boolean;
    /** Snapshot arbitrary binary chunks;message boundaries carry no RTSP framing meaning. Syntax/budget faults are terminal. */
    push(bytes: Uint8Array): readonly NeonRtspInterleavedRecord[];
    /** Reject a truncated final record. */ finish(): void;
    close(): void;
    stats(): {
        readonly partial: boolean;
        readonly completedRecords: number;
        readonly bufferedBytes: number;
        readonly retainedChunkBytes: number;
        readonly fragments: number;
    };
}
/** Independent response-only RTSP1 + RFC2326 interleaved parser. No Buffer,network,SDK or eager backend.
 * Header bytes are scanned once;body/fragments are copied once on completion,without repeated concatenation.
 * Folded/duplicate headers,invalid lengths and server requests are not accepted. Native decimal text survives raw/headers.
 */
export declare function createNeonRtspInterleavedDecoder(options?: NeonRtspInterleavedOptions): NeonRtspInterleavedDecoder;
