import type { ViatomOptions, ViatomMetadata, ViatomConnection, ViatomFrame } from "../../types.js";
import type { ViatomS3Parameters } from "../../oxy-s3/types.js";
import type { ViatomOxyModel } from "../types.js";
import type { viatomOxyModelProfiles } from "../profiles.js";
/** Explicit common-Oxy A5/E8FB plaintext demand edition;not the classic14839/FE60 or OxyII model table. */
export interface ViatomOxyA5Options<M extends ViatomOxyModel = ViatomOxyModel> extends Omit<ViatomOptions, "family" | "expectedSerial" | "expectedInfo" | "expectedInfoPayload" | "hid" | "waveform" | "fileAccess"> {
    readonly profile: "oxy-a5-demand-sdk139-plaintext";
    readonly model: M;
    /** Independent native E1 snapshot;stable hardware/version/branch/file/device/protocol/serial pins,not calendar/MTU. */
    readonly expectedInfoPayload: Uint8Array;
    /** Optional host assertion only. Required for F1/F2/F3/F4;no vendor private-key/auth negotiation is reproduced. */
    readonly fileAccess?: {
        readonly mode: "host-prepared-plaintext";
        readonly maxChunkBytes: number;
    };
}
export interface ViatomOxyA5Metadata<M extends ViatomOxyModel = ViatomOxyModel> extends ViatomMetadata<"oxy2"> {
    readonly profile: "oxy-a5-demand-sdk139-plaintext";
    readonly model: M;
    readonly sdkModelId: (typeof viatomOxyModelProfiles)[M]["sdkModelId"];
    /** family:'oxy2' identifies the canonical A5 envelope/data engine,not the manufacturer product family. */
    readonly productFamily: "common-oxy";
    readonly radio: "e8fb";
    readonly identity: "selected-link-and-stable-binary-info";
    /** Pinned common dispatcher uses OxyFile/dofd,not OxyII's trailer body. Explicit versions/mode still required by reader. */
    readonly storedOximetryFamily: "oxy";
}
/** Canonical E1 INFO,04 combined sensor,05/0701 raw IR/red/motion,00 config,E4 battery and explicit F1..F4 files.
 * Raw optical uses the shared A5 count/nine-byte-row shape,not classic short-ACK semantics.
 * Source bytes/host receipt clocks remain alongside common data. No automatic feed/polling or file decoding. */
export interface ViatomOxyA5Connection<M extends ViatomOxyModel = ViatomOxyModel> extends Omit<ViatomConnection<"oxy2">, "getConfig"> {
    metadata(): ViatomOxyA5Metadata<M>;
    /** Explicit readonly00;complete SDK12-byte config and opaque extensions,not generic40-byte config. */
    getConfig(): Promise<ViatomOxyA5Config>;
    /** Explicit02 parameter query. Full duration/status/SpO2/PI/pulse/flags/motion/battery/interval states,
     * optional80-byte vendor sleep summary and complete frame. Separate from combined04 display waveform. */
    getParameters(): Promise<{
        readonly data: ViatomS3Parameters;
        readonly frame: ViatomFrame & {
            readonly family: "oxy2";
            readonly command: 2;
        };
        readonly source: ViatomOptions["source"];
    }>;
}
export interface ViatomOxyA5Config {
    readonly profile: "oxy-a5-config12-sdk139";
    readonly switches: number;
    readonly spo2Switch: {
        readonly bit0: boolean;
        readonly bit1: boolean;
    };
    readonly heartRateSwitch: {
        readonly bit4: boolean;
        readonly bit5: boolean;
    };
    readonly unknownSwitchBits: number;
    readonly spo2Threshold: number;
    readonly pulseLow: number;
    readonly pulseHigh: number;
    readonly motor: number;
    readonly buzzer: number;
    readonly displayMode: number;
    readonly brightness: number;
    readonly storageIntervalRaw: number;
    readonly utcRaw: number;
    readonly autoSwitchRaw: number;
    readonly algorithmAveragingTimeRaw: number;
    readonly extensions: Uint8Array;
    readonly raw: Uint8Array;
}
