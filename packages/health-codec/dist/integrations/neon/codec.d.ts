import { type NeonGaze, type NeonEyeEvent, type NeonImu, type NeonRtpPacket, type NeonSenderReport, type NeonClockAnchor } from './models.js';
export declare function neonInteger(n: number, min: number, max: number): number;
export declare function neonBytes(input: Uint8Array, max?: number): Uint8Array<ArrayBuffer>;
export declare function decodeNeonGaze(input: Uint8Array): NeonGaze;
export declare function decodeNeonEyeEvent(input: Uint8Array): NeonEyeEvent;
/** Small independent protobuf wire reader for the published ImuPacket descriptor. Unknown fields retained; groups unsupported explicitly. */
export declare function decodeNeonImu(input: Uint8Array): NeonImu;
export declare function decodeNeonRtp(input: Uint8Array): NeonRtpPacket;
/** Parse complete compound RTCP; sender report bodies retain all bytes, including receiver reports/extensions. */
export declare function decodeNeonRtcp(input: Uint8Array): readonly NeonSenderReport[];
/** Nearest signed32-bit RTP delta, exact rational NTP-to-nanosecond floor. Caller must supply an explicit NTP era and matching SSRC. */
export declare function neonUnixNanoseconds(packet: NeonRtpPacket, anchor: NeonClockAnchor, clockRate: number): bigint;
