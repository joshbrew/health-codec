import type { MentalabControl, MentalabNativeOptions, MentalabInfoPin } from "./native-types.js";
export declare function mentalabNativeConfig<G extends readonly MentalabControl[]>(input: MentalabNativeOptions<G>): {
    wire: {
        profile: "explorepy-e0263d7";
        timestampBytes: 4 | 8;
        maxPayloadBytes: number;
    };
    source: Readonly<import("../../../core/source.js").SourceIdentity>;
    transport: MentalabNativeOptions["transport"];
    controls: MentalabControl[];
    expectedInfo: MentalabInfoPin | undefined;
    commandTimeNs: () => bigint;
    signal: AbortSignal | undefined;
    limits: {
        maxQueuedPackets: number;
        maxQueuedBytes: number;
        commandTimeoutMs: number;
        timeoutMs: number;
        closeTimeoutMs: number;
        maxChunkBytes: number;
    };
    protocol: "usb" | "ble";
    acquisition: "host-native" | "usb" | "bluetooth";
};
