import type { ViatomBpm188Frame, ViatomBpm188Info, ViatomBpm188Record, ViatomBpm188Data } from "./types.js";
/** Public readonly encoder only:INFO3,state24 or history23. No SDK time/start/stop command. */
export declare function encodeViatomBpm188Request(type: 3 | 23 | 24): Uint8Array<ArrayBuffer>;
/** Selected0240DD,signed-positive content length1..127,one XOR byte. Fixed132-byte scratch;strict corruption failure. */
export declare function createViatomBpm188Decoder(): {
    readonly bufferedBytes: number;
    push(input: Uint8Array): ViatomBpm188Frame[];
};
export declare function decodeViatomBpm188Info(input: Uint8Array): ViatomBpm188Info;
/** Complete14-byte record payload,BE16 pressures/store ID and minute-precision civil fields. Never read checksum as missing record data. */
export declare function decodeViatomBpm188Record(input: Uint8Array): ViatomBpm188Record;
/** Consumes a decoded frame. Unknown non-control message bytes are the SDK's BE16 live pressure path. */
export declare function decodeViatomBpm188Data(frame: ViatomBpm188Frame): ViatomBpm188Data;
