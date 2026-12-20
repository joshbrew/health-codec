import type { ViatomEcgFamily, ViatomEcgLive, ViatomEcgInfo, ViatomEcgCalibration } from "./types.js";
/** Same granted GATT service as classic Oxy;the ECG A5 envelopes/payloads are selected explicitly by family. */
export declare const viatomEcgGatt: Readonly<{
    service: "14839ac4-7d7e-415c-9a42-167340cf2339";
    command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
    response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare function decodeViatomEcgInfo<const F extends ViatomEcgFamily>(family: F, input: Uint8Array): ViatomEcgInfo<F>;
/** Strict native20-byte parameters +u16 count+signed16LE samples. No tail repair,sentinel interpolation,filtering or clock reconstruction. */
export declare function decodeViatomEcgLive<const F extends "er1" | "er2">(family: F, input: Uint8Array, calibration?: ViatomEcgCalibration): ViatomEcgLive<F>;
