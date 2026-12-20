import type { ViatomAirBpFrame, ViatomAirBpInfo, ViatomAirBpBattery, ViatomAirBpConfig, ViatomAirBpData } from "./types.js";
/** Read-only public encoder:only INFO E1,battery E4 and config00. AirBP04/08 are measurement/test controls,not harmless live queries. */
export declare function encodeViatomAirBpRequest(command: 0 | 225 | 228): Uint8Array;
/** Strict incremental selected A5/00,length31+error flag,CRC8/07 decoder. No scan/resync across corrupted pinned frames.
 * One fixed bounded scratch buffer;each original complete frame is detached once. Burst output capped256.
 */
export declare function createViatomAirBpDecoder(maxPayloadBytes?: number): {
    readonly bufferedBytes: number;
    push(input: Uint8Array): ViatomAirBpFrame[];
};
export declare function decodeViatomAirBpInfo(input: Uint8Array): ViatomAirBpInfo;
export declare function decodeViatomAirBpBattery(input: Uint8Array): ViatomAirBpBattery;
export declare function decodeViatomAirBpConfig(input: Uint8Array): ViatomAirBpConfig;
/** Native result/state/pressure payloads and extensions;no clinical validity inference or timestamp conversion. */
export declare function decodeViatomAirBpLive(command: 4 | 6 | 7 | 8, input: Uint8Array): ViatomAirBpData;
