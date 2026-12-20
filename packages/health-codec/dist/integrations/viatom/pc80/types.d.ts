import type { SourceIdentity } from "../../../core/index.js";
export interface ViatomPc80Frame {
    readonly command: number;
    readonly payload: Uint8Array;
    readonly raw: Uint8Array;
}
export type ViatomPc80Calibration = "native-counts" | "documented-centered-1/330";
export interface ViatomPc80Wave {
    /** Exact unsigned16 source words,including upper nibble. */
    readonly rawWords: Uint16Array;
    /** Native low12-bit waveform counts,0..4095;not centered or multiplied by display gain. */
    readonly values: Uint16Array;
    readonly unit: "native-count";
    readonly documentedNominalRateHz: 150;
    readonly calibration: ViatomPc80Calibration;
    /** Optional explicit (count-2048)/330 scale;unknown gain does not alter source counts. */
    readonly millivolts: Float64Array | null;
    readonly raw: Uint8Array;
}
export interface ViatomPc80Result {
    /** Seven original BCD calendar bytes,year occupies the first two. No timezone/UTC interpretation. */
    readonly calendarBcd: Uint8Array;
    readonly heartRate: number;
    /** Original source result code;no translated clinical advice or recomputation. */
    readonly resultCode: number;
    readonly raw: Uint8Array;
}
export interface ViatomPc80DecodeOptions {
    /** AA is ambiguous between live and stored transfer. Defaultunknown preserves bytes. */
    readonly transferMode?: "unknown" | "continuous" | "recording";
    readonly calibration?: ViatomPc80Calibration;
}
export type ViatomPc80Packet = {
    readonly kind: "info";
    readonly softwareBytes: Uint8Array;
    readonly hardwareBcd: number;
    readonly algorithmBcd: number;
    readonly serial: null;
    readonly raw: Uint8Array;
} | {
    readonly kind: "battery";
    readonly levelRaw: number;
    readonly quarterRange: readonly [number, number] | null;
    readonly raw: Uint8Array;
} | {
    readonly kind: "transfer";
    readonly deviceType: number;
    readonly flagsRaw: number;
    readonly filterMode: number;
    readonly transferMode: "continuous" | "recording";
    readonly serialBytes: Uint8Array;
    readonly raw: Uint8Array;
} | {
    readonly kind: "continuous";
    readonly sequence: number;
    readonly wave: ViatomPc80Wave;
    readonly heartRate: number;
    readonly heartRateInvalid: boolean;
    readonly leadOff: boolean;
    readonly gainCode: number;
    readonly displayGain: number | null;
    readonly flagsRaw: number;
    readonly voltageRaw: number;
    readonly voltageVolts: number;
    readonly raw: Uint8Array;
} | {
    readonly kind: "fast";
    readonly sequence: number;
    readonly gainCode: number;
    readonly displayGain: number | null;
    readonly channelCode: number;
    readonly measureMode: number;
    readonly measureStage: number;
    readonly heartRate: number;
    readonly leadOff: boolean;
    readonly structureCode: number;
    readonly wave: ViatomPc80Wave | null;
    readonly result: ViatomPc80Result | null;
    readonly data: Uint8Array;
    readonly raw: Uint8Array;
} | {
    readonly kind: "continuous-end";
    readonly sequence: number;
    readonly raw: Uint8Array;
} | {
    readonly kind: "record-chunk";
    readonly sequence: number;
    readonly bytes: Uint8Array;
    readonly raw: Uint8Array;
} | {
    readonly kind: "opaque";
    readonly command: number;
    readonly raw: Uint8Array;
};
export interface ViatomPc80Reading {
    readonly source: SourceIdentity;
    readonly index: number;
    readonly frame: ViatomPc80Frame;
    readonly packet: ViatomPc80Packet;
    /** Provider's final-byte receipt time,never reconstructed acquisition UTC. */
    readonly clock: {
        readonly kind: "utc-ms";
        readonly timeMs: number;
    };
    readonly clockBasis: "host-receipt";
}
/** Host-owned authorized notification/bridge feed. The provider handles native permissions,selection,handshakes,ACKs and radio buffering. */
export interface ViatomPc80Feed {
    readonly id: string;
    readonly closed: boolean;
    /** One bounded chunk or null when idle;must honor lifetime cancellation. No implicit polling timer in this codec. */
    read(signal: AbortSignal): Promise<{
        readonly bytes: Uint8Array;
        readonly receivedTimeMs: number;
    } | null>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export interface ViatomPc80FeedOptions {
    readonly session?: never;
    readonly profile: "pc80b-150hz-v1";
    readonly source: SourceIdentity;
    readonly expectedDeviceId: string;
    readonly open: (signal: AbortSignal) => ViatomPc80Feed | Promise<ViatomPc80Feed>;
    readonly calibration?: ViatomPc80Calibration;
    /** Only for a reviewed,already prepared host feed;otherwise AA stays opaque until a native55 transfer declaration. */
    readonly initialTransferMode?: "unknown" | "continuous" | "recording";
    /** Default/hard max16384 bytes per source chunk. */
    readonly maxChunkBytes?: number;
    /** Default64,hard1024 source chunks per demand read,then capacity error;no hot unbounded fragment loop. */
    readonly maxChunksPerRead?: number;
    /** Default2000ms,max30000ms to close/fence the host feed;uncertain cleanup reports forced and retains ownership. */
    readonly closeTimeoutMs?: number;
}
