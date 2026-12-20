import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
/** A5 5A,12bit length with raw high-nibble flags,command,payload,two unparsed trailer bytes. Source length15 consumes an extra physical byte. */
export interface ViatomFhr666Frame {
    readonly family: "fhr666";
    readonly command: number;
    readonly declaredLengthRaw: number;
    readonly lengthFlagsRaw: number;
    readonly length15ExtraByte: boolean;
    readonly raw: Uint8Array;
    readonly payload: Uint8Array;
    readonly trailerRaw: Uint8Array;
    readonly integrity: "header-length-only-no-checksum";
    readonly receivedTimeMs?: number;
}
export interface ViatomFhr666Info {
    readonly kind: "info";
    /** Complete source payload,not just interpreted prefix. */ readonly raw: Uint8Array;
    readonly unparsedPrefixRaw: number;
    readonly deviceNameBytes: Uint8Array;
    /** Four source bytes as Java signed-byte->char;no UTF8,trim or generated replacement identity. */ readonly deviceName: string;
    readonly deviceNameEncoding: "sdk-signed-byte-java-char";
    readonly unparsedMiddle: Uint8Array;
    /** Unsigned payload7;source documented range60..240,not a clamp/clinical-validity statement. */ readonly heartRateRaw: number;
    /** Unsigned payload8;documented0..6,not a normalized volume percentage. */ readonly volumeRaw: number;
    /** Unsigned payload9;documented0..2. */ readonly strengthRaw: number;
    /** Unsigned payload10;documented0..6,not a battery percentage. */ readonly batteryLevelRaw: number;
    readonly outsideDocumentedRange: {
        readonly heartRate: boolean;
        readonly volume: boolean;
        readonly strength: boolean;
        readonly battery: boolean;
    };
    readonly extensions: Uint8Array;
}
/** SDK publishes the complete command0A payload as byte[]. Encoding,PCM format,rate and channel count are unestablished. */
export interface ViatomFhr666Audio {
    readonly kind: "audio";
    readonly raw: Uint8Array;
    readonly encoding: "unspecified";
    readonly sampleRateHz: null;
    readonly channels: null;
}
export type ViatomFhr666Data = ViatomFhr666Info | ViatomFhr666Audio | {
    readonly kind: "opaque";
    readonly command: number;
    readonly raw: Uint8Array;
    readonly reason: "short-info" | "unknown-command";
};
export interface ViatomFhr666Options {
    readonly profile: "fhr666-sdk139";
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    /** Optional exact4 source name bytes checked on each complete info report. A product name is not a device serial/authenticated identity. */ readonly expectedDeviceNameBytes?: Uint8Array;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Includes full frame;default/hard4099,minimum7. Fixed scratch and no unbounded append. */ readonly maxFrameBytes?: number;
    /** Default64/hard4096 retained records. */ readonly maxBufferedFrames?: number;
    /** Default1MiB/hard64MiB,array backing bytes plus2*device-name UTF16 length;not exact JS heap. */ readonly maxBufferedBytes?: number;
}
export type ViatomFhr666DeviceOptions = Omit<ViatomFhr666Options, "signal">;
export interface ViatomFhr666Reading {
    readonly kind: "fhr666-data";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: ViatomFhr666Data;
    readonly frame: ViatomFhr666Frame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
    /** Host-retained encoded byte index only,never a sample/time/loss counter. Present only for audio reports. */ readonly audioStartByteIndex?: number;
}
export interface ViatomFhr666Metadata {
    readonly profile: "fhr666-sdk139";
    readonly model: "FHR-666(BLE)";
    readonly sdkModelId: 28;
    readonly deviceId: string;
    readonly mode: "passive-zero-write";
    readonly identity: "selected-link-and-stable-reported-name-not-serial";
    readonly explicitDeviceNamePin: boolean;
    readonly reportedDeviceNameBytes: Uint8Array | null;
    readonly lastInfo: ViatomFhr666Info | null;
    readonly integrity: "header-length-only-no-checksum";
    readonly automaticClockSync: false;
    readonly automaticPolling: false;
    readonly audioEncoding: "unspecified";
    readonly continuity: "not-established";
    readonly maxFrameBytes: number;
    readonly maxBufferedFrames: number;
    readonly maxBufferedBytes: number;
}
export interface ViatomFhr666Connection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): ViatomFhr666Metadata;
    /** Nonblocking shared passive info/audio/opaque FIFO. SDK query/control methods are stubs;no write/poll is sent. */ read(): Promise<ViatomFhr666Reading | null>;
    stats(): {
        readonly frames: number;
        readonly queuedFrames: number;
        readonly queuedBytes: number;
        readonly receivedRecords: number;
        readonly deliveredRecords: number;
        readonly discardedRecords: number;
        readonly pendingBytes: number;
        readonly receivedAudioBytes: number;
    };
    close(): Promise<{
        readonly forced: boolean;
        readonly linkClosed: boolean;
        readonly discardedRecords: number;
        readonly partialBytes: number;
        readonly nativeAcquisitionStopped: false;
    }>;
}
