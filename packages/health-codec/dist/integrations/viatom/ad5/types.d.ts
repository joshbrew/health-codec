import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink, CommandGattProtocol } from "../../../transports/bluetooth/command-gatt.js";
/** Shared AD5/MD1000 SDK wire contract:fixed17-byte FF FC frame. No length/checksum/counter/trailer validation exists in the source contract. */
export interface ViatomAd5Frame {
    readonly family: "ad5";
    readonly command: number;
    readonly raw: Uint8Array;
    readonly payload: Uint8Array;
    readonly receivedTimeMs?: number;
    readonly integrity: "header-only-no-checksum";
}
export interface ViatomAd5Data {
    readonly kind: "heart-rate";
    readonly raw: Uint8Array;
    /** Byte2 is logged by the SDK but does not select a different decoder. */
    readonly command: number;
    /** All8 bytes3..10,including padding/nontext bytes. Not authenticated identity. */
    readonly serialBytes: Uint8Array;
    /** Strict UTF8 followed by Java trim(U+0000..0020 at edges);null for invalid UTF8. SDK uses replacement decoding instead. */
    readonly serial: string | null;
    readonly serialUtf8Valid: boolean;
    /** Unsigned byte11. Channel role,validity/sentinel and exact wire unit are not established by this SDK contract. */
    readonly hr1: number;
    /** Unsigned byte12;not inferred to mean a second fetus,maternal pulse or a second time sample. */
    readonly hr2: number;
    /** Full ignored source tail13..16;no checksum/status/clock invented. */
    readonly unparsedTail: Uint8Array;
}
export interface ViatomAd5Reading {
    readonly kind: "ad5-data";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: ViatomAd5Data;
    readonly frame: ViatomAd5Frame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export interface ViatomAd5ControlReceipt {
    readonly control: "start-realtime" | "stop-realtime";
    readonly raw: Uint8Array;
    /** No source command reply is established;does not attest stream state or physical shutdown. */
    readonly acknowledgement: "transport-write-only";
}
/** Shared options for explicit source-profile factories;no public transport/model probing. */
export interface ViatomAd5SessionOptions {
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    /** Optional exact8 native serial bytes checked on every report. First received bytes are also pinned for the connection. */
    readonly expectedSerialBytes?: Uint8Array;
    /** Omit for passive subscription. Explicit opt-in sends the SDK enable packet after the configured delay. */
    readonly startup?: "realtime";
    /** Default2000ms matches SDK start/stop delay;0..30000 host override for known/tested environments. */
    readonly controlDelayMs?: number;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Default32/hard4096 records. */
    readonly maxBufferedFrames?: number;
    /** Default256KiB/hard64MiB,array backing bytes plus2*serial UTF16 length;not exact JS heap. */
    readonly maxBufferedBytes?: number;
}
export interface ViatomAd5Options extends ViatomAd5SessionOptions {
    readonly profile: "vtm-ad5-sdk139";
}
export type ViatomAd5DeviceOptions = Omit<ViatomAd5Options, "signal">;
/** Common reported identity/resource/control evidence;profile-specific model/ID stay literal. */
export interface ViatomAd5MetadataFields {
    readonly deviceId: string;
    readonly identity: "selected-link-and-stable-reported-serial";
    readonly reportedSerialBytes: Uint8Array | null;
    readonly reportedSerial: string | null;
    readonly explicitSerialPin: boolean;
    readonly integrity: "header-only-no-checksum";
    readonly automaticClockSync: false;
    readonly automaticPolling: false;
    readonly continuity: "not-established";
    readonly startup: "passive" | "realtime";
    readonly controlDelayMs: number;
    readonly lastControl: ViatomAd5ControlReceipt | null;
    readonly maxBufferedFrames: number;
    readonly maxBufferedBytes: number;
}
export interface ViatomAd5Metadata extends ViatomAd5MetadataFields {
    readonly profile: "vtm-ad5-sdk139";
    readonly model: "VTM AD5";
    readonly sdkModelId: 50;
}
/** Internal explicit-profile binding;public factories supply their own frozen reviewed policy. */
export interface ViatomAd5SessionProfile {
    readonly profile: string;
    readonly model: string;
    readonly sdkModelId: number;
    readonly deviceId: string;
    readonly gatt: CommandGattProtocol;
}
export type ViatomAd5ProfileMetadata<P extends ViatomAd5SessionProfile> = ViatomAd5MetadataFields & Pick<P, "profile" | "model" | "sdkModelId">;
export interface ViatomAd5Connection<M extends ViatomAd5MetadataFields = ViatomAd5Metadata> {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): M;
    /** Nonblocking shared FIFO. No device query/poll is sent. */
    read(): Promise<ViatomAd5Reading | null>;
    /** Source FF FD 00*8 FC;no native ACK. Explicit call may enable transmission/acquisition. */
    startRealtime(): Promise<ViatomAd5ControlReceipt>;
    /** Source FF FA 0A 0A;no native ACK. Disconnect never automatically sends this. */
    stopRealtime(): Promise<ViatomAd5ControlReceipt>;
    stats(): {
        readonly frames: number;
        readonly queuedFrames: number;
        readonly queuedBytes: number;
        readonly receivedRecords: number;
        readonly deliveredRecords: number;
        readonly discardedRecords: number;
        readonly pendingBytes: number;
    };
    close(): Promise<{
        readonly forced: boolean;
        readonly linkClosed: boolean;
        readonly discardedRecords: number;
        readonly partialBytes: number;
        readonly nativeAcquisitionStopped: false;
    }>;
}
