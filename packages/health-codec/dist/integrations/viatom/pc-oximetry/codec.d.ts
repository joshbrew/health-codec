import type { PcOximetryFrame, PcOximetryInfo, PcOximetryData } from "./types.js";
export type PcOximetryRequest = "info-f0" | "info-0f" | "serial" | "branch" | "parameters" | "wave" | "heartbeat";
/** Internal canonical AA55 request frame;device facades own the finite supported vocabulary. */
export declare function encodePcOximetryFrame(type: number, message: number, input?: Uint8Array): Uint8Array;
/** Reviewed query/stream/heartbeat requests only. No generic register/clock/serial/code writer. */
export declare function encodePcOximetryRequest(operation: PcOximetryRequest, value?: boolean | number): Uint8Array;
/** AA55/type/u8-length/message/body/reflectedCRC8(8C/init0). Length counts message+body+CRC.
 * Fixed259-byte scratch;strict failure after corruption,no scan/resync or unbounded append buffer.
 */
export declare function createPcOximetryDecoder<const F extends string>(family: F): {
    push(input: Uint8Array): readonly PcOximetryFrame<F>[];
    readonly bufferedBytes: number;
    /** Erase retained partial bytes and reset the bounded parser for explicit reuse. */
    reset(): void;
    finish(): {
        frames: number;
    };
};
export declare function decodePcOximetryInfo(input: Uint8Array, format: "f0" | "0f"): PcOximetryInfo;
/** Internal canonical SDK uppercase hexadecimal nibble text,not a semantic version. */
export declare const pcOximetryHexVersion: (n: number) => string;
/** Shared selected F0 INFO edition with SDK hexadecimal nibble strings. Raw/version/name ownership is unchanged. */
export declare function decodePcOximetryHexInfo(input: Uint8Array): {
    kind: "info";
    raw: Uint8Array;
    softwareBytes: Uint8Array;
    hardwareByte: number;
    nameBytes: Uint8Array;
    deviceName: string | null;
    sdkDeviceName: string;
    format: "f0";
    versionEncoding: "hex-nibble-text";
    softwareVersion: string;
    hardwareVersion: string;
};
/** Complete reviewed fields plus original extensions;unknown type/message pairs stay opaque.
 * Input is a decoded selected plaintext frame. Ciphertext is not auto-detected or decrypted.
 */
export declare function decodePcOximetryData<F extends string>(frame: PcOximetryFrame<F>, family: F): PcOximetryData;
