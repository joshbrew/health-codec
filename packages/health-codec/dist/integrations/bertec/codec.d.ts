import { type BertecProfile, type BertecDeviceInfo, type BertecBatch, type BertecMetadata } from "./types.js";
export declare const bertecLayout: Readonly<{
    profile: "bertec-2.57-le-pack8";
    deviceInfoBytes: 616;
    frameHeaderBytes: 8;
    deviceDataBytes: 168;
    channelDataBytes: 132;
    additionalOffset: 136;
    maxChannels: 32;
    maxDevices: 32;
}>;
export declare function bertecInteger(value: number, min?: number, max?: number): number;
/** Pure exact2.57 pack8 little-endian DeviceInfo memory parser. No struct pointers or SDK imports. Text is UTF-8 replacement-decoded;raw retains EEPROM bytes. */
export declare function decodeBertecDeviceInfo(input: Uint8Array, options: {
    readonly profile: BertecProfile;
    readonly index: number;
}): BertecDeviceInfo;
/** One owned snapshot,per-channel Float32 arrays and exact BigUint64 clocks. Known-size rows only;no reinterpretation of USB,older SDK or callback pointers. */
export declare function decodeBertecFrames(input: Uint8Array, metadata: BertecMetadata): BertecBatch;
/** Pinned exact device set,unique serials and verified raw metadata;does not establish firmware/calibration correctness. */
export declare function validateBertecMetadata(value: BertecMetadata, serialNumbers: readonly string[]): BertecMetadata;
