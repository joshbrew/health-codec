import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { SerialBytePort, SerialPortLike } from "../../../transports/serial/byte-port.js";
import type { MentalabWireOptions, MentalabWireConnection, MentalabWireBatch, MentalabWireInfo, MentalabWirePacket, MentalabWireDiagnostics, MentalabWireError } from "./types.js";
export type MentalabControl = "samplingRate" | "impedance" | "testSignal" | "formatMemory" | "resetSettings";
export type MentalabSampleRate = 250 | 500 | 1000 | 2000 | 4000 | 8000 | 16000;
export type MentalabCommand = {
    readonly kind: "samplingRate";
    readonly sampleRateHz: MentalabSampleRate;
} | {
    readonly kind: "impedance";
    readonly enabled: boolean;
} | {
    readonly kind: "testSignal";
    readonly channelMask: number;
} | {
    readonly kind: "formatMemory";
} | {
    readonly kind: "resetSettings";
};
export interface MentalabEncodedCommand {
    readonly command: MentalabCommand;
    readonly opcode: number;
    /** Exact14-byte API2BCMD frame. Command stamp is4 opaque big-endian bytes,distinct from4/8-byte incoming device ticks. */
    readonly bytes: Uint8Array;
}
export interface MentalabCommandReceipt extends MentalabEncodedCommand {
    readonly operationIndex: number;
    readonly transportWriteCompleted: true;
    readonly ack: Extract<MentalabWirePacket, {
        kind: "ack";
    }>;
    readonly status: Extract<MentalabWirePacket, {
        kind: "command-status";
    }>;
    /** Opcode/order matched receipts only. The public source does not define status-byte success semantics or transaction authentication. */
    readonly applied: "not-established";
}
export interface MentalabNativePort extends SerialBytePort {
}
export interface MentalabUsbPort extends SerialPortLike {
    getInfo(): {
        readonly usbVendorId?: number;
        readonly usbProductId?: number;
    };
}
export type MentalabNativeTransport = {
    readonly kind: "bluetooth";
    readonly device: DeviceHandle;
    readonly expectedDeviceId: string;
} | {
    readonly kind: "usb";
    readonly port: MentalabUsbPort;
} | {
    readonly kind: "host";
    readonly protocol: "ble" | "usb";
    readonly openPort: (signal: AbortSignal) => MentalabNativePort | Promise<MentalabNativePort>;
};
export interface MentalabInfoPin {
    readonly id?: 96 | 97 | 98 | 99 | 100;
    readonly firmwareWord?: number;
    /** Exact source board text,including any NULs. Not authenticated identity. */
    readonly boardId?: string;
}
export interface MentalabNativeOptions<G extends readonly MentalabControl[] = readonly MentalabControl[]> extends Omit<MentalabWireOptions, "openPort"> {
    readonly transport: MentalabNativeTransport;
    /** Optional exact comparisons against every INFO observation;no hardware identity is inferred if omitted. */
    readonly expectedInfo?: MentalabInfoPin;
    /** Explicit host method grants. Default empty/read-only. No setting/memory/reset command runs during setup. */
    readonly controls?: G;
    /** Default512/hard65536 decoded packets. Overflow fails closed without overwrite. Consume streams continuously for live acquisition. */
    readonly maxQueuedPackets?: number;
    /** Default8MiB/hard64MiB,counts decoded backing buffers and conservative scalar/structure storage. Not a total JS/driver heap bound. */
    readonly maxQueuedBytes?: number;
    /** Default5000ms,range1..120000. Missing/out-of-order command receipts close the session;no automatic retry. */
    readonly commandTimeoutMs?: number;
    /** Optional host clock,default Unix nanoseconds derived from Date.now(). The SDK-compatible stamp uses the first8 hexadecimal digits,padded to4 bytes,not low32 bits. */
    readonly commandTimeNs?: () => bigint;
}
export interface MentalabUsbPreparation {
    readonly stopWriteCompleted: boolean;
    readonly discardedBytes: number;
    readonly minimumSettleMs: 1000;
    readonly requiredQuietMs: 100;
    readonly startWriteCompleted: boolean;
    readonly deviceStoppedConfirmed: false;
}
export interface MentalabNativeBatch extends MentalabWireBatch {
    readonly packet: MentalabWirePacket;
    readonly done: false;
    readonly native: {
        readonly transport: "bluetooth" | "usb" | "host-native";
        readonly protocol: "ble" | "usb";
        readonly retainedBytes: number;
        /** Last INFO state,not a per-sample certification. IDs96/97 do not establish actual impedance mode. */
        readonly impedanceMode: "observed-enabled" | "observed-disabled" | "unknown";
    };
}
export interface MentalabNativeStats extends MentalabWireDiagnostics {
    readonly queuedPackets: number;
    readonly queuedBytes: number;
    readonly peakQueuedPackets: number;
    readonly peakQueuedBytes: number;
    readonly deliveredPackets: number;
    readonly discardedPackets: number;
}
export interface MentalabNativeMetadata {
    readonly profile: "explorepy-e0263d7";
    readonly timestampBytes: 4 | 8;
    readonly acquisition: "bluetooth" | "usb" | "host-native";
    readonly latestInfo: MentalabWireInfo | null;
    readonly native: {
        readonly protocol: "ble" | "usb";
        readonly observedInfoId: number | null;
        readonly expectedInfo: MentalabInfoPin | null;
        readonly controls: readonly MentalabControl[];
        readonly usbPreparation: MentalabUsbPreparation | null;
        readonly lastCommand: {
            readonly command: MentalabEncodedCommand;
            readonly operationIndex: number;
            readonly state: "pending" | "replies-received" | "failed";
            readonly ack: Extract<MentalabWirePacket, {
                kind: "ack";
            }> | null;
            readonly status: Extract<MentalabWirePacket, {
                kind: "command-status";
            }> | null;
        } | null;
    };
}
export interface MentalabNativeCloseResult extends Awaited<ReturnType<MentalabWireConnection["close"]>> {
    readonly usbStopWriteCompleted: boolean | null;
    readonly discardedPackets: number;
    readonly discardedRetainedBytes: number;
    readonly failure?: {
        readonly code: MentalabWireError["code"];
    };
}
export interface MentalabNativeSession extends MentalabWireConnection {
    readonly lastFailure: MentalabWireError | undefined;
    read(): Promise<MentalabNativeBatch>;
    stats(): MentalabNativeStats;
    metadata(): MentalabNativeMetadata;
    close(): Promise<MentalabNativeCloseResult>;
}
type Setter<K extends MentalabControl> = K extends "samplingRate" ? {
    /** Explicit samplingRate grant. Encode one pinned A1 rate code and await matching ACK/status plus write completion.
     * Model/firmware acceptance is separate;the receipt preserves status and reports applied:'not-established'. No implicit retry. */
    setSamplingRate(sampleRateHz: MentalabSampleRate): Promise<MentalabCommandReceipt>;
} : K extends "impedance" ? {
    /** Explicit impedance grant. A7 enables/A6 disables native tone mode;does not compute electrode ohms or install filters.
     * Raw ACK/status remain uninterpreted;per-packet provenance changes only after an observed INFO update. */
    setImpedanceMode(enabled: boolean): Promise<MentalabCommandReceipt>;
} : K extends "testSignal" ? {
    /** Explicit testSignal grant. AA takes one integer mask0..255;not a guessed32-channel or ADC-layout setting.
     * Returns owned raw ACK/status snapshots,transportWriteCompleted:true and applied:'not-established'. */
    setTestSignal(channelMask: number): Promise<MentalabCommandReceipt>;
} : K extends "formatMemory" ? {
    /** Explicit destructive formatMemory grant. Sends A3/0 to erase device memory;never called during setup.
     * No automatic retry after timeout/disconnect. Ordered receipts do not establish successful erasure. */
    formatMemory(): Promise<MentalabCommandReceipt>;
} : {
    /** Explicit resetSettings grant. Sends A8/0 to restore settings and may reboot/disconnect the headset.
     * Missing replies are an uncertain outcome;no automatic reconnect,restore or retry. */
    resetSettings(): Promise<MentalabCommandReceipt>;
};
type Intersect<U> = (U extends unknown ? (x: U) => void : never) extends (x: infer I) => void ? I : never;
/** Literal grants expose exactly those typed native methods. */
export type MentalabNativeConnection<G extends readonly MentalabControl[] = readonly []> = MentalabNativeSession & ([G[number]] extends [never] ? {} : Intersect<Setter<G[number]>>);
export {};
