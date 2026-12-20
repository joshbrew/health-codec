import type { CommandGattLink } from "../../transports/bluetooth/command-gatt.js";
import { ViatomError, type ViatomHidSelection, type ViatomHidIdentity, type ViatomHidStats } from "./types.js";
/** Exact64-byte report data;identifier stays separate. No clipping,padding repair or byte loss. */
export declare function decodeViatomHidReport(input: Uint8Array, reportId?: number): {
    readonly raw: Uint8Array;
    readonly bytes: Uint8Array;
};
export declare function encodeViatomHidReport(input: Uint8Array): Uint8Array;
/** Validate identity/descriptors before opening. No chooser or first-matching-device fallback. */
export declare function validateViatomHid(s: ViatomHidSelection, id: string): ViatomHidIdentity;
export interface ViatomHidLink extends CommandGattLink {
    /** Input report host UTC receipt is preserved across trace backpressure. */
    subscribe(receive: (bytes: Uint8Array, receivedTimeMs?: number) => void): Promise<void>;
    identity(): ViatomHidIdentity;
    stats(): ViatomHidStats;
}
/** Owned HID event stream over the canonical bounded native-port lifecycle. Passive waits have no idle deadline. */
export declare function openViatomHidLink(selection: ViatomHidSelection, expectedDeviceId: string, options?: {
    signal?: AbortSignal;
    timeoutMs?: number;
    closeTimeoutMs?: number;
    onError?: (error: ViatomError) => void;
}): ViatomHidLink;
