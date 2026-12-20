import type { CommandGattChannelLink } from "../../transports/bluetooth/command-gatt.js";
import type { MendiOptions, MendiConnection, MendiReading, MendiBluetooth } from "./session-types.js";
export declare function validateMendiOptions(input: MendiOptions): {
    device: import("../../transports/bluetooth/types.js").DeviceHandle;
    enableOpticalOnStart?: boolean;
    clock?: () => number;
    signal?: AbortSignal;
    onReading: (reading: MendiReading) => void | Promise<void>;
    onError?: (error: Error) => void;
    openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattChannelLink | Promise<CommandGattChannelLink>;
    expected: Readonly<{
        deviceId: string;
        firmware: string;
        hardware: string;
    }>;
    source: Readonly<import("../../core/source.js").SourceIdentity>;
    notifications: any[];
    controls: any[];
    maxBytes: number;
    maxFields: number;
    maxWriteBytes: number;
    timeoutMs: number;
    closeTimeoutMs: number;
    maxPendingReadings: number;
    maxRetainedBytes: number;
};
/** Explicit chooser,compatible with the existing browser or Capacitor structural facade. No discovery at import/construction. */
export declare function requestMendiDevice(bluetooth?: MendiBluetooth): Promise<import("../../transports/bluetooth/types.js").DeviceHandle>;
/** Own a selected V4 link with exact identity pins,finite notification credit and explicit native controls.
 * Start/stop only the configured subscriptions. No retries,polling,reconnect,clock reconstruction or cloud fallback.
 */
export declare function connectMendi(input: MendiOptions): Promise<MendiConnection>;
