import type { SourceIdentity } from "../../../core/index.js";
import type { PcOximetryFrame, PcOximetryInfo, PcOximetryParameters, PcOximetryWave, PcOximetryOptions, PcOximetryClose } from "../pc-oximetry/types.js";
import type { ViatomCheckmeCalendar } from "../checkme/calendar.js";
export type ViatomPc68Frame = PcOximetryFrame<"pc68">;
/** PC68 firmware strings use hexadecimal nibble characters rather than decimal nibble expansion. */
export interface ViatomPc68Info extends PcOximetryInfo {
    readonly format: "f0";
    readonly versionEncoding: "hex-nibble-text";
}
export interface ViatomPc68Parameters extends PcOximetryParameters {
    readonly checkProbe: boolean;
    readonly voltageCodeRaw: number;
    readonly voltageVolts: number;
    /** Native low5 bits yield0..3.1V;README says0..3.2V. No endpoint correction is invented. */ readonly voltageEncoding: "low5-div10";
}
export type ViatomPc68Wave = PcOximetryWave;
export interface ViatomPc68Calendar extends ViatomCheckmeCalendar {
    readonly raw: Uint8Array;
    readonly clockBasis: "device-civil";
    readonly yearEncoding: "uint16-be";
}
export interface ViatomPc68Config {
    readonly kind: "config";
    readonly raw: Uint8Array;
    readonly alertCodeRaw: number;
    readonly alert: boolean;
    readonly spo2LowRaw: number;
    readonly pulseLowRaw: number;
    readonly pulseHighRaw: number;
    readonly pulseBeepCodeRaw: number;
    readonly pulseBeep: boolean;
    readonly sensorAlertCodeRaw: number;
    readonly sensorAlert: boolean;
}
export interface ViatomPc68Heartbeat {
    readonly kind: "heartbeat";
    readonly raw: Uint8Array;
    readonly intervalRaw: number;
    readonly flagsRaw: number;
    readonly probeOff: boolean;
    readonly pulseSearching: boolean;
    readonly checkProbe: boolean;
    readonly voltageFlagsRaw: number;
    readonly voltageCodeRaw: number;
    readonly voltageVolts: number;
    readonly batteryQuarter: number;
    readonly waveEnabled: boolean;
    readonly parameterFlagsRaw: number;
    readonly parametersEnabled: boolean;
}
export type ViatomPc68Data = ViatomPc68Info | ViatomPc68Parameters | ViatomPc68Wave | ViatomPc68Config | ViatomPc68Heartbeat | {
    readonly kind: "time";
    readonly raw: Uint8Array;
    readonly calendar: ViatomPc68Calendar;
} | {
    readonly kind: "serial";
    readonly raw: Uint8Array;
    readonly printableAscii: string | null;
} | {
    readonly kind: "stream-ack";
    readonly stream: "parameters" | "wave";
    readonly raw: Uint8Array;
} | {
    readonly kind: "transfer";
    readonly stage: "directory-or-metadata" | "content";
    readonly raw: Uint8Array;
} | {
    readonly kind: "opaque";
    readonly typeRaw: number;
    readonly messageRaw: number;
    readonly raw: Uint8Array;
};
export interface ViatomPc68Reading {
    readonly kind: "pc68-data";
    readonly source: SourceIdentity;
    readonly index: number;
    readonly data: ViatomPc68Data;
    readonly frame: ViatomPc68Frame;
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
    readonly waveStartIndex?: number;
}
export type ViatomPc68Options = PcOximetryOptions<"pc68-sdk139", "PC-68B"> & {
    readonly expectedSerialPayload: Uint8Array;
};
export type ViatomPc68DeviceOptions = Omit<ViatomPc68Options, "signal">;
export interface ViatomPc68Metadata {
    readonly profile: "pc68-sdk139";
    readonly model: "PC-68B";
    readonly deviceId: string;
    readonly info: ViatomPc68Info;
    readonly infoResponse: ViatomPc68Frame;
    readonly serialResponse: ViatomPc68Frame;
    readonly identity: "selected-link-info-and-serial";
    readonly requestedStreams: ViatomPc68Options["streams"];
    readonly automaticPolling: false;
    readonly automaticHeartbeat: boolean;
    readonly automaticClockSync: false;
    readonly continuity: "not-established";
}
export interface ViatomPc68Reply<D extends ViatomPc68Data = ViatomPc68Data> {
    readonly data: D;
    readonly frame: ViatomPc68Frame;
}
export interface ViatomPc68TransferOptions {
    /** Body-byte cap(default4MiB,hard64MiB);checked before recording allocation. */ readonly maxBytes?: number;
    /** Original response wire bytes(default8MiB,hard64MiB). */ readonly maxWireBytes?: number;
    /** Default8192,hard65536 responses including header. */ readonly maxFrames?: number;
    /** Whole operation default120s,hard1h;no idle-time completion. */ readonly timeoutMs?: number;
    readonly signal?: AbortSignal;
}
export interface ViatomPc68FileEntry {
    readonly index: number;
    readonly calendar: ViatomPc68Calendar;
    readonly frame: ViatomPc68Frame;
}
export interface ViatomPc68FileList {
    readonly source: SourceIdentity;
    readonly requestRaw: Uint8Array;
    readonly header: ViatomPc68Frame;
    readonly declaredEntries: number;
    readonly entries: readonly ViatomPc68FileEntry[];
    readonly receivedWireBytes: number;
    readonly complete: true;
    readonly completion: "declared-contiguous-index-count";
    readonly integrity: "frame-crc-only";
    readonly snapshot: "not-established";
}
export interface ViatomPc68FileDownload {
    readonly source: SourceIdentity;
    readonly requestedIndex: number;
    readonly requestRaw: Uint8Array;
    readonly header: ViatomPc68Frame;
    readonly declaredSamples: number;
    readonly sdkDeclaredSamplesSigned: number;
    readonly bytes: Uint8Array;
    readonly frames: readonly ViatomPc68Frame[];
    readonly receivedWireBytes: number;
    readonly complete: true;
    readonly completion: "declared-byte-count";
    readonly integrity: "frame-crc-only";
    /** Native transfer header has no established echoed identity/timestamp contract. Index selection is host association. */
    readonly association: "caller-selected-directory-index";
    readonly snapshot: "not-established";
}
export type ViatomPc68Close = PcOximetryClose;
export interface ViatomPc68Connection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): ViatomPc68Metadata;
    getInfo(): Promise<ViatomPc68Reply<ViatomPc68Info>>;
    getSerial(): Promise<ViatomPc68Reply<Extract<ViatomPc68Data, {
        kind: "serial";
    }>>>;
    /** Read all reviewed alarm/threshold/beep fields;never writes configuration. */ getConfig(): Promise<ViatomPc68Reply<ViatomPc68Config>>;
    /** Read native BE16-year civil time;does not synchronize the device clock. */ getTime(): Promise<ViatomPc68Reply<Extract<ViatomPc68Data, {
        kind: "time";
    }>>>;
    setStreaming(stream: "parameters" | "wave", enabled: boolean): Promise<ViatomPc68Reply<Extract<ViatomPc68Data, {
        kind: "stream-ack";
    }>>>;
    heartbeat(intervalByte?: number): Promise<ViatomPc68Reply<ViatomPc68Heartbeat>>;
    /** ExplicitFFFF directory request;requires header and every contiguous row,including zero-entry completion. */
    listFiles(options?: ViatomPc68TransferOptions & {
        readonly maxEntries?: number;
    }): Promise<ViatomPc68FileList>;
    /** Explicit native directory index0..65534;requires metadata and exact declared byte count. No partial success. */
    readFile(index: number, options?: ViatomPc68TransferOptions): Promise<ViatomPc68FileDownload>;
    read(): Promise<ViatomPc68Reading | null>;
    stats(): {
        readonly frames: number;
        readonly queuedFrames: number;
        readonly receivedLiveFrames: number;
        readonly deliveredLiveFrames: number;
        readonly retainedWaveSamples: number;
        readonly pendingBytes: number;
        readonly transferActive: boolean;
        readonly automaticHeartbeats: number;
        readonly skippedHeartbeatTicks: number;
    };
    close(): Promise<ViatomPc68Close>;
}
