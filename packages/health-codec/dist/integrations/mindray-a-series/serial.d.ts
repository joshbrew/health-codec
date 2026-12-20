import { type MindrayAseriesCodecOptions, type MindrayAseriesSerialOptions, type MindrayAseriesSerialFrame, type MindrayAseriesSerialDecoder } from "./types.js";
/** Exact guide Appendix A CRC over payload bytes only. Empty input returns0.
 * Pure calculation accepts binary octets,including bytes forbidden inside an MLLP body;max16MiB-4. */
export declare function mindrayAseriesCrc(input: Uint8Array): number;
/** One complete serial frame;copies the caller's visible bytes once. Does not open/write a port or interpret payload. */
export declare function decodeMindrayAseriesSerial(input: Uint8Array, options: MindrayAseriesCodecOptions): MindrayAseriesSerialFrame;
/** Pure serial framing,not an observation request/ACK grant. Payload remains exact;no field/clock/version repair. */
export declare function encodeMindrayAseriesSerial(payload: Uint8Array, options: MindrayAseriesCodecOptions): MindrayAseriesSerialFrame;
/** Same canonical MLLP framer used by Ethernet;explicitly removes and verifies the serial-only CRC suffix.
 * No background queue,SDK,serial backend,character decoding or patient/measurement inference. */
export declare function createMindrayAseriesSerialDecoder(options: MindrayAseriesSerialOptions): MindrayAseriesSerialDecoder;
/** Internal demand adapter:locate a candidate boundary,then let the canonical MLLP/CRC decoder validate it.
 * Stops exactly where the receiver stops. No byte-at-a-time push objects,successor-frame decode or frame queue. */
export declare function createAseriesSerialFeedDecoder(options: MindrayAseriesSerialOptions): Readonly<{
    feed(input: Uint8Array, emit: (frame: MindrayAseriesSerialFrame) => boolean | void): number;
    stats: () => Readonly<{
        closed: boolean;
        pendingBytes: number;
        capacityBytes: number;
        failed: boolean;
    }>;
    close(): void;
}>;
