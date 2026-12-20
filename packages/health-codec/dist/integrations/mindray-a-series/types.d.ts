/** Explicit layout pin from the retrieved guide's body,not its broader download filename.
 * Selecting it does not identify/validate a connected device or firmware. */
export type MindrayAseriesProfile = "a-series-dsp-03.03.00";
/** Guide defaults only. Host-selected configuration may differ; no port is configured by importing this object. */
export declare const mindrayAseriesSerialSettings: Readonly<{
    readonly baudRate: 115200;
    readonly dataBits: 8;
    readonly stopBits: 1;
    readonly parity: "none";
    readonly flowControl: "none";
}>;
export type MindrayAseriesErrorCode = "input" | "format" | "checksum" | "capacity" | "truncated" | "failed" | "unsupported" | "ambiguous" | "aborted" | "closed" | "busy" | "deadline" | "transport" | "ownership";
export declare class MindrayAseriesError extends Error {
    readonly code: MindrayAseriesErrorCode;
    readonly name = "MindrayAseriesError";
    /** Present after owned startup cleanup when a receipt is available. Byte/Ethernet details remain distinct;not an acquisition-stop acknowledgment. */
    readonly closeResult?: import("../../local/byte-session.js").ByteSessionCloseReport | import("./feed-types.js").MindrayAseriesEthernetCloseReport;
    constructor(code: MindrayAseriesErrorCode);
}
export interface MindrayAseriesCodecOptions {
    readonly profile: MindrayAseriesProfile;
    /** Payload only,excluding4CRC characters and3MLLP boundary bytes. Default1MiB,max16MiB-4,min1. */
    readonly maxMessageBytes?: number;
}
export interface MindrayAseriesSerialOptions extends MindrayAseriesCodecOptions {
    /** Default64KiB,max1MiB,min1. Split larger host chunks explicitly. */
    readonly maxChunkBytes?: number;
    /** Default64,max4096,min1. Earlier valid frames survive a later error. */
    readonly maxFramesPerChunk?: number;
}
export interface MindrayAseriesSerialFrame {
    readonly profile: MindrayAseriesProfile;
    readonly transport: "serial-crc";
    /** One owned complete0x0b + payload +4ASCII hex CRC +0x1c0x0d frame. */
    readonly raw: Uint8Array;
    /** View into raw. Opaque optimized serial message,not normalized/repaired ER7 or an Ethernet message. */
    readonly payload: Uint8Array;
    /** Verified checksum: reflected0x1021,zero seed,no final complement;not generic PPP FCS defaults. */
    readonly checksum: number;
    /** Original4ASCII hex characters. Encoders use uppercase;decoders retain either source case. */
    readonly checksumText: string;
}
export type MindrayAseriesSerialBatch = {
    readonly status: "ok";
    readonly frames: readonly MindrayAseriesSerialFrame[];
    readonly pendingBytes: number;
} | {
    readonly status: "error";
    readonly frames: readonly MindrayAseriesSerialFrame[];
    readonly pendingBytes: 0;
    readonly error: MindrayAseriesErrorCode;
};
export interface MindrayAseriesSerialDecoder {
    /** One bounded host chunk. Error clears pending data and latches failure until explicit reset.
     * Complete verified frames preceding an error remain available;later frames are never reported valid. */
    push(bytes: Uint8Array): MindrayAseriesSerialBatch;
    /** Finalize input;an incomplete boundary/message/checksum returns truncated. */
    finish(): MindrayAseriesSerialBatch;
    /** Explicit new stream,not reconnection or retry. Clears pending data/failure. */
    reset(): void;
    stats(): Readonly<{
        pendingBytes: number;
        capacityBytes: number;
        failed: boolean;
    }>;
}
