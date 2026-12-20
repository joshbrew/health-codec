import type { DeviceBluetooth } from "../../transports/bluetooth/types.js";
import { type MetaWearOptions, type MetaWearConnection } from "./types.js";
/** Call inside a browser/native user gesture. Secure context and platform Bluetooth permission are required. Chooser is never run implicitly during setup. */
export declare function requestMetaWearDevice(bluetooth?: DeviceBluetooth): Promise<import("../../transports/bluetooth/types.js").DeviceHandle>;
/** Independent protocol session. No vendor SDK,workers,backend or timer is loaded at import. One bounded register transaction and one demand reader;no reconnect/retry. */
export declare function createMetaWear(input: MetaWearOptions): MetaWearConnection;
