import { type WebGazerOptions, type WebGazerSession } from "./types.js";
/** Open one owned browser frame. SDK/model imports and camera permission happen here,never on module import or device registration. */
export declare function createWebGazer(input: WebGazerOptions): WebGazerSession;
