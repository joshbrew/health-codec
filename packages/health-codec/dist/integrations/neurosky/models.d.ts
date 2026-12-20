import type { SourceIdentity } from '../../core/index.js';
export type ThinkGearJson = null | boolean | number | string | readonly ThinkGearJson[] | ThinkGearObject;
export interface ThinkGearObject {
    readonly [key: string]: ThinkGearJson | undefined;
}
export declare class ThinkGearError extends Error {
    readonly code: 'input' | 'format' | 'checksum' | 'capacity' | 'closed' | 'aborted' | 'deadline' | 'busy' | 'ownership' | 'transport' | 'approval' | 'unsupported' | 'clock';
    constructor(code: 'input' | 'format' | 'checksum' | 'capacity' | 'closed' | 'aborted' | 'deadline' | 'busy' | 'ownership' | 'transport' | 'approval' | 'unsupported' | 'clock');
}
/** Fresh exclusively owned serial/socket transport. A native read/close must honor cancellation/closure. */
export interface ThinkGearPort {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    read(): Promise<{
        readonly bytes: Uint8Array;
        readonly receivedTimeMs: number;
    }>;
    write(bytes: Uint8Array): Promise<void>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export declare const thinkGearBands: readonly ["delta", "theta", "lowAlpha", "highAlpha", "lowBeta", "highBeta", "lowGamma", "midGamma"];
export type ThinkGearPowers = Readonly<Record<typeof thinkGearBands[number], number>>;
type Row<K extends string, C extends number, V> = {
    readonly kind: K;
    readonly code: C;
    readonly extendedCodeLevel: 0;
    readonly value: V; /** Original native value bytes,view of owned packet raw. */
    readonly bytes: Uint8Array;
};
/** The current serial code table does not define blink strength or a Mind-wandering code. Those stay unknown on direct serial. */
export type ThinkGearRow = Row<'battery', 0x01, number> | Row<'poorSignal', 0x02, number> | Row<'heartRate', 0x03, number> | Row<'attention', 0x04, number> | Row<'meditation', 0x05, number> | Row<'raw8', 0x06, number> | Row<'rawMarker', 0x07, number> | Row<'raw16', 0x80, number> | Row<'powerFloat', 0x81, ThinkGearPowers> | Row<'powerAsic', 0x83, ThinkGearPowers> | Row<'rrInterval', 0x86, number> | {
    readonly kind: 'unknown';
    readonly code: number;
    readonly extendedCodeLevel: number;
    readonly bytes: Uint8Array;
};
export interface ThinkGearPacket {
    readonly raw: Uint8Array;
    readonly payload: Uint8Array;
    readonly checksum: number;
    readonly rows: readonly ThinkGearRow[];
}
export interface ThinkGearDecoderStats {
    readonly validPackets: number;
    readonly checksumFailures: number;
    readonly headerFailures: number;
    readonly payloadFailures: number;
    readonly discardedBytes: number;
    readonly pendingBytes: number;
}
/** Native connector powers name their final band highGamma,where the serial table names it midGamma. No alias/rescaling is applied. */
export interface ThinkGearConnectorPowers extends ThinkGearObject {
    readonly delta?: number;
    readonly theta?: number;
    readonly lowAlpha?: number;
    readonly highAlpha?: number;
    readonly lowBeta?: number;
    readonly highBeta?: number;
    readonly lowGamma?: number;
    readonly highGamma?: number;
}
export interface ThinkGearTelemetry extends ThinkGearObject {
    readonly poorSignalLevel?: number;
    /** Zero is an unavailable native estimate,not a measurement of zero attention. */
    readonly eSense?: ThinkGearObject & {
        readonly attention?: number;
        readonly meditation?: number;
    };
    readonly eegPower?: ThinkGearConnectorPowers;
    /** Native connector value; physical units/model calibration are not inferred. */
    readonly rawEeg?: number;
    readonly rawEegMulti?: ThinkGearObject & {
        readonly ch1?: number;
        readonly ch2?: number;
        readonly ch3?: number;
        readonly ch4?: number;
        readonly ch5?: number;
        readonly ch6?: number;
        readonly ch7?: number;
        readonly ch8?: number;
    };
    readonly blinkStrength?: number;
    readonly mentalEffort?: number;
    readonly familiarity?: number;
    /** Native history/event timestamp,unit/epoch not specified by the TGSP page. Never relabelled UTC. */
    readonly timeStamp?: number;
}
export interface ThinkGearUser extends ThinkGearObject {
    readonly userName: string;
    readonly userId: number;
}
export interface ThinkGearConnectorMessage extends ThinkGearTelemetry {
    readonly isAuthorized?: boolean;
    readonly status?: string;
    readonly sessionId?: number;
    readonly filePath?: string;
    readonly availableSessionIds?: readonly (ThinkGearObject & {
        readonly sessionId: number;
        readonly timeStamp: number;
    })[] | null;
    readonly data?: readonly ThinkGearTelemetry[];
    readonly appNames?: readonly string[] | null;
    readonly users?: readonly ThinkGearUser[];
    readonly setUserSuccess?: ThinkGearUser;
    readonly deleteUserSuccess?: ThinkGearUser;
}
export interface ThinkGearJsonFrame {
    readonly native: ThinkGearConnectorMessage;
    readonly text: string; /** Original object bytes including its CR delimiter; optional CRLF's LF is framing whitespace. */
    readonly raw: Uint8Array;
}
export interface ThinkGearSerialBatch {
    readonly protocol: 'thinkgear-serial';
    readonly source: SourceIdentity;
    readonly sequence: number;
    readonly receivedTimeMs: number;
    readonly packets: readonly ThinkGearPacket[];
    /** Signed16-bit native counts from0x80,never assumed microvolts. */ readonly raw16: Int16Array;
    /** Unsigned high-bit native output from0x06; not synthesized from raw16. TGEM-only in reviewed documentation. */ readonly raw8: Uint8Array;
    /** Host-declared nominal rate,not measured source timing. */ readonly sampleRateHz: number | undefined;
    /** Counts only received raw16 words,not an exact device sample counter or loss-corrected timestamp. */ readonly firstReceivedRaw16Index: number;
    /** Counts accepted host configuration writes,not firmware ACKs or an atomic packet-format boundary. */ readonly configurationGeneration: number;
    readonly diagnostics: ThinkGearDecoderStats;
    readonly clock: 'received-order-no-device-clock';
    readonly lossDetection: 'checksum-and-framing-only-no-sample-counter';
}
export interface ThinkGearConnectorBatch {
    readonly protocol: 'thinkgear-connector';
    readonly source: SourceIdentity;
    readonly sequence: number;
    readonly receivedTimeMs: number;
    readonly authorizationMode: 'required' | 'legacy-no-auth';
    readonly messages: readonly ThinkGearJsonFrame[];
    readonly sampleRateHz: number | undefined;
    readonly firstReceivedRawIndex: number;
    readonly clock: 'received-order-no-device-clock';
    readonly lossDetection: 'no-native-sample-counter';
}
export type NeuroSkyBatch = ThinkGearSerialBatch | ThinkGearConnectorBatch;
export interface ThinkGearCloseReport {
    readonly forced: boolean;
    readonly portClosed: boolean;
    readonly partialBytes: number; /** No serial/TGSP global stop or recording mutation is fabricated. */
    readonly nativeAcquisitionStopped: false;
    readonly recordingMayContinue: boolean;
}
export {};
