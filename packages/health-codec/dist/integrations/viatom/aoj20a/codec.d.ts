import type { ViatomAoj20aFrame, ViatomAoj20aInfo, ViatomAoj20aTemperature, ViatomAoj20aDeviceError, ViatomAoj20aRecord } from "./types.js";
/** XOR bytes1..penultimate, excluding AA start and checksum. */
export declare function viatomAoj20aChecksum(bytes: Uint8Array): number;
/** Only reviewed info/history/temperature requests. D2 clock and D4 deletion are not exposed. */
export declare function encodeViatomAoj20aRequest(command: "info" | "history" | "temperature"): Uint8Array;
/** Strict bounded byte framer. C1 physical payload3 and CE payload1 preserve the original declared length byte. */
export declare function createViatomAoj20aDecoder(): {
    readonly bufferedBytes: number;
    reset(): void;
    push(input: Uint8Array): readonly ViatomAoj20aFrame[];
};
/** Three documented INFO fields; every additional byte/unknown flag remains raw. */
export declare function decodeViatomAoj20aInfo(input: Uint8Array): ViatomAoj20aInfo;
export declare function decodeViatomAoj20aTemperature(input: Uint8Array): ViatomAoj20aTemperature;
export declare function decodeViatomAoj20aError(input: Uint8Array): ViatomAoj20aDeviceError;
/** Native history prefix8:sequence,year-2000,month,day,hour,minute,big-endian temperature hundredths. No timezone/seconds invented. */
export declare function decodeViatomAoj20aRecord(input: Uint8Array): ViatomAoj20aRecord;
