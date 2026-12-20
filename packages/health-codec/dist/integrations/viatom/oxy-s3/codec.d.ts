import type { ViatomS3Frame, ViatomS3Info, ViatomS3Data, ViatomS3Streams } from "./types.js";
/** Selected A5 plaintext envelope only;no automatic fallback to classic AA/55 or encrypted/FE60 editions. */
export declare function createViatomS3Decoder(maxPayloadBytes?: number): {
    readonly bufferedBytes: number;
    reset(): void;
    push(bytes: Uint8Array): readonly ViatomS3Frame[];
};
export declare function encodeViatomS3Request(command: 225 | 16, sequence: number, body?: Uint8Array): Uint8Array;
/** Validates a complete explicit mask and emits bits0 parameters,1 wave,2 PPG,3 accelerometer. */
export declare function viatomS3StreamMask(s: ViatomS3Streams): number;
export declare function decodeViatomS3Info(input: Uint8Array): ViatomS3Info;
/** Pure selected automatic payloads17/18/19/20 decimal;unknown commands fail instead of borrowing another layout. */
export declare function decodeViatomS3Data(command: 17 | 18 | 19 | 20, input: Uint8Array): ViatomS3Data;
