import { type HidBytePort } from "../../local/ports.js";
import { type GoDirectLink, type GoDirectOptions, type GoDirectBluetooth, type GoDirectHid } from "./types.js";
/** Browser user gesture required. Existing Capacitor Bluetooth adapter can be injected explicitly. */
export declare function requestGoDirectBluetoothDevice(bluetooth?: GoDirectBluetooth): Promise<import("../../transports/bluetooth/types.js").DeviceHandle>;
/** USB uses WebHID,not WebUSB. No chooser or native HID runtime is opened on import. */
export declare function requestGoDirectHidDevice(hid?: GoDirectHid): Promise<import("./types.js").GoDirectHidDevice>;
/** Explicit host-owned HID port route. Report IDs stay separate;report payload begins with native fragment length,followed by up to63 bytes and padding. */
export declare function goDirectHidLink(port: HidBytePort, options: {
    id: string;
    reportId: number;
    inputReportId: number;
}, fail: (error?: unknown) => void): GoDirectLink;
/** Selected direct GATT or WebHID transport;authentication/SDK backends are not silently loaded. */
export declare function openGoDirectTransport(options: GoDirectOptions, signal: AbortSignal, fail: (error?: unknown) => void): GoDirectLink;
