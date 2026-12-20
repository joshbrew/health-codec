import type { ViatomLpBp2wUser, ViatomLpBp2wEcgRecord, ViatomLpBp2wBloodPressure } from "./lpbp2w/types.js";
export declare function decodeViatomCuffEcgRow(raw: Uint8Array, at?: number): ViatomLpBp2wEcgRecord;
export declare function decodeViatomCuffUser(raw: Uint8Array): ViatomLpBp2wUser;
export declare function decodeViatomCuffBpRow(r: Uint8Array): ViatomLpBp2wBloodPressure;
