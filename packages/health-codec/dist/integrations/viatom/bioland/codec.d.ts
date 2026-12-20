import type { ViatomBiolandFrame, ViatomBiolandClock, ViatomBiolandInfo, ViatomBiolandData } from "./types.js";
/** Source checksum:(2+sum(all bytes except final checksum)) mod256. */
export declare function viatomBiolandChecksum(input: Uint8Array): number;
/** Snapshot/validate six binary request-clock fields;only years2000..2255 fit the SDK wire byte. */
export declare function snapshotBiolandClock(input: ViatomBiolandClock): ViatomBiolandClock;
/** Finite INFO00/glucose03 requests only. Both require explicit caller clock bytes;no clock-free request is established. */
export declare function encodeViatomBiolandRequest(operation: "info" | "glucose", clock: ViatomBiolandClock): Uint8Array;
/** Strict55/u8-total-length/command/body/checksum. Fixed255-byte scratch,no scanning,at most256 frames and64KiB input per push. */
export declare function createViatomBiolandDecoder(): {
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
    push(input: Uint8Array): readonly ViatomBiolandFrame[];
};
/** Native five-byte INFO prefix plus all serial bytes. Invalid UTF8 remains bytes rather than a fabricated identity. */
export declare function decodeViatomBiolandInfo(input: Uint8Array): ViatomBiolandInfo;
/** Complete glucose/countdown/no-data/handshake/INFO and opaque payloads,without clinical/UTC inference. */
export declare function decodeViatomBiolandData(frame: ViatomBiolandFrame): ViatomBiolandData;
