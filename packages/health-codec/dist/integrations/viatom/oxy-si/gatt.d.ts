import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { ViatomSiLink } from "./types.js";
/** Both audited characteristic pairs are required;this is one native connection/lease,not two competing connections. */
export declare const viatomSiGatt: Readonly<{
    classic: Readonly<{
        service: "14839ac4-7d7e-415c-9a42-167340cf2339";
        command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
        response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
        maxWriteBytes: 20;
        maxNotifyBytes: 65536;
    }>;
    automatic: Readonly<{
        service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
        command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
        response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
        maxWriteBytes: 20;
        maxNotifyBytes: 65536;
    }>;
}>;
export declare function openViatomSiGatt(device: DeviceHandle | undefined, expectedDeviceId: string, signal: AbortSignal, fail: (error?: unknown) => void): ViatomSiLink;
