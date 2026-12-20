import type { MentalabNativeOptions, MentalabNativePort } from "./native-types.js";
/** Fresh request options for an explicit user-gesture chooser;does not open a chooser itself. */
export declare function mentalabBluetoothRequest(): {
    filters: {
        namePrefix: string;
    }[];
    optionalServices: string[];
};
export declare function mentalabUsbRequest(): {
    filters: {
        usbVendorId: number;
        usbProductId: number;
    }[];
};
/** Bounded O(1) FIFO shared by decoded acquisition and notification adapters. */
export declare function mentalabFifo<T>(maxCount: number, maxBytes: number): {
    readonly size: number;
    readonly bytes: number;
    readonly peakCount: number;
    readonly peakBytes: number;
    push(value: T, cost: number): void;
    shift(): T | null;
    clear(): {
        count: number;
        bytes: number;
    };
};
/** Native transports share the existing selected GATT/serial owners;host ports use the canonical byte-session lease directly. */
export declare function openMentalabNativePort(options: MentalabNativeOptions, signal: AbortSignal): Promise<MentalabNativePort>;
