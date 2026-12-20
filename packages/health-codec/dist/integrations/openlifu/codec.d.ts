import { type OpenLifuLimits, type OpenLifuPacket } from "./types.js";
/** Native CRC16/CCITT-FALSE:poly1021,seedFFFF,no reflection/final XOR.
 * Covers packet bytes1..8+payload;excludes AA,CRC bytes and DD. */
export declare function openLifuCrc16(input: Uint8Array): number;
/** Decode exactly one complete native packet,with checked declared length,markers
 * and CRC. Trailing bytes are rejected. Unlike the SDK's permissive slicing,this
 * cannot accept a short payload or CRC followed by an unrelated final DD. */
export declare function decodeOpenLifuPacket(input: Uint8Array, limits?: OpenLifuLimits): OpenLifuPacket;
/** Bounded aligned native stream decoder. Length-driven framing permits AA/DD
 * within payloads. Bad markers,lengths or CRC fail closed with an owned diagnostic
 * prefix;there is no blind resynchronization,implicit discard or background work.
 * Callback false stops at that packet boundary and returns exactly consumed bytes. */
export declare function createOpenLifuDecoder(limits?: OpenLifuLimits): Readonly<{
    close: () => void;
    stats: () => {
        packets: number;
        wireBytes: number;
        pendingBytes: number;
        partialBytes: number;
        capacityBytes: number;
        closed: boolean;
    };
    feed(input: Uint8Array, emit: (packet: OpenLifuPacket) => boolean | void): number;
}>;
