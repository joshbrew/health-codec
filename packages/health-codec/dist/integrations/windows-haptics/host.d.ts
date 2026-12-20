import { type WindowsInputHapticsHost, type WindowsInputHapticsBridge } from "./types.js";
/** Caller-authenticated native transport;no SDK,global bridge or worker is installed. Concrete host stays under .api. */
export declare function createWindowsInputHapticsBridge<H extends WindowsInputHapticsHost>(host: H): WindowsInputHapticsBridge & {
    readonly host: H;
};
