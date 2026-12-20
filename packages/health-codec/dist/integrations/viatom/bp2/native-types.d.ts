import type { SourceIdentity } from "../../../core/index.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { ViatomFrame, ViatomOxy2Info } from "../types.js";
import type { ViatomBp2DecodeOptions, ViatomBp2Live, ViatomBp2Status } from "./types.js";
import type { ViatomA5FileOptions, ViatomA5FileDownload } from "../file-transfer.js";
import type { ViatomFileEntry } from "../types.js";
export interface ViatomBp2FileOptions extends ViatomA5FileOptions<"bp2"> {
}
export interface ViatomBp2FileDownload extends ViatomA5FileDownload<"bp2"> {
}
export interface ViatomBp2Info extends Omit<ViatomOxy2Info, "family" | "projectId" | "fileVersion"> {
    readonly family: "bp2";
    readonly headerProfile: "bp2-sdk139-info38";
    /** Native bytes17..19,not assigned Oxy file/project meanings. All trailing bytes remain in raw. */
    readonly reserved17To19: Uint8Array;
}
export interface ViatomBp2InfoPins {
    /** Exact nonempty printable ASCII serial,at most18 bytes for this selected INFO profile. */
    readonly serial: string;
    /** Exact eight printable source branch bytes;no SDK trim/marketing-name matching. */
    readonly branch: string;
    /** Native version tuple in displayed order (bytes4,3,2,1);compared as unsigned bytes. */
    readonly firmware: readonly [number, number, number, number];
    readonly deviceType: number;
}
export interface ViatomBp2NativeOptions extends ViatomBp2DecodeOptions {
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    readonly expectedInfo: ViatomBp2InfoPins;
    /** Explicit caller-reviewed successful reply byte;SDK's permissive dispatch does not establish one universal value. */
    readonly responseStatus: number;
    /** echo-request verifies byte4. preserve accepts a device-owned counter,retaining it without claiming request echo. */
    readonly responseCounter: "echo-request" | "preserve";
    /** Exactly one already selected granted browser/Capacitor device or owned host byte-link. No scan/download. */
    readonly device?: DeviceHandle;
    readonly openLink?: (signal: AbortSignal, fail: (error?: unknown) => void) => CommandGattLink | Promise<CommandGattLink>;
    /** Default5000,max300000ms per setup/native request. */
    readonly timeoutMs?: number;
    /** Default2000,max30000ms including transport close/pending-work fencing. */
    readonly closeTimeoutMs?: number;
    /** Default8192,max65535. Native payload cap is separate from waveform sample cap. */
    readonly maxPayloadBytes?: number;
    /** Default0,max1000ms between writes of at most20 bytes/native transport limit. */
    readonly writePauseMs?: number;
    readonly signal?: AbortSignal;
}
export interface ViatomBp2Reading {
    readonly kind: "bp2-live";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: ViatomBp2Live;
    readonly frame: ViatomFrame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export interface ViatomBp2StatusReading {
    readonly kind: "bp2-status";
    readonly source: SourceIdentity;
    readonly data: ViatomBp2Status;
    readonly frame: ViatomFrame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
export interface ViatomBp2Metadata {
    readonly profile: "bp2-sdk139-rt";
    readonly deviceId: string;
    readonly info: ViatomBp2Info;
    readonly infoResponse: ViatomFrame;
    readonly mode: "readonly-demand";
    readonly responseStatus: number;
    readonly responseCounter: ViatomBp2NativeOptions["responseCounter"];
    readonly calibration: NonNullable<ViatomBp2DecodeOptions["calibration"]>;
    readonly documentedLiveEcgRateHz: 250;
    readonly automaticPolling: false;
}
export interface ViatomBp2Close {
    readonly forced: boolean;
    readonly linkClosed: boolean;
    /** Closing the link does not stop or alter a device measurement. */
    readonly nativeAcquisitionStopped: false;
    /** null before any F2 attempt;false while uncertain;true only after acknowledged F4. */
    readonly fileReadClosed: boolean | null;
}
export interface ViatomBp2Connection {
    /** Connect,subscribe,verify INFO E1 only. No time sync/config writes/start measurement/background poll. */
    readonly ready: Promise<void>;
    readonly closed: boolean;
    /** Detached last verified INFO snapshot;available after close for diagnostics once ready succeeded. */
    metadata(): ViatomBp2Metadata;
    /** One command08 demand reply,including original frame/source/final-byte receipt time. */
    read(): Promise<ViatomBp2Reading>;
    /** Command06 nine-byte device/battery status,does not read ECG or start a measurement. */
    getStatus(): Promise<ViatomBp2StatusReading>;
    /** Re-request E1 and recheck all identity/branch/firmware pins. */
    getInfo(): Promise<ViatomBp2Info>;
    /** Command00 read-only native configuration frame;payload is preserved without assuming a firmware-specific schema. */
    getConfig(): Promise<ViatomFrame>;
    /** F1 selected u8 count<=127 plus exact16-byte NUL-padded native slots. No automatic file download. */
    listFiles(): Promise<{
        readonly source: SourceIdentity;
        readonly files: readonly ViatomFileEntry[];
        readonly raw: ViatomFrame;
    }>;
    /** F2 exact4-byte size,F3 bounded absolute offsets,F4 acknowledgement. Returns original opaque bytes. */
    readFile(name: string, options?: ViatomBp2FileOptions): Promise<ViatomBp2FileDownload>;
    stats(): {
        readonly frames: number;
        readonly polls: number;
        readonly statusReads: number;
    };
    close(): Promise<ViatomBp2Close>;
}
