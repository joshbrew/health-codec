import { type MovisensOptions, type MovisensLink, type MovisensBluetooth } from "./types.js";
/** Call inside a user gesture. Uses the existing structural Web Bluetooth/Capacitor chooser;no SDK import. */
export declare function requestMovisensDevice(bluetooth?: MovisensBluetooth): Promise<import("../../transports/bluetooth/types.js").DeviceHandle>;
/** Direct,explicitly unprotected historical profile only. SDK5 protected firmware requires a host-authenticated plaintext link. */
export declare function movisensGattLink(options: MovisensOptions<boolean>, signal: AbortSignal, fail: (error?: unknown) => void): MovisensLink;
