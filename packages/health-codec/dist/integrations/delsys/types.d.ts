import type { SourceIdentity } from "../../core/index.js";
import type { TrignoPort, TrignoSamples, TrignoQuery, TrignoSensorQuery, TrignoChannelQuery } from "./protocol.js";
/** Host-owned byte port: ready/read/write/close are separate from Trigno framing. */
export interface TrignoBytePort {
    readonly ready: Promise<unknown>;
    readonly closed: boolean;
    read(options?: {
        signal?: AbortSignal;
    }): Promise<{
        readonly bytes: Uint8Array;
    }>;
    write(bytes: Uint8Array, options?: {
        signal?: AbortSignal;
    }): Promise<void>;
    close(): unknown;
}
export interface TrignoReply<Value = string> {
    readonly command: string;
    readonly text: string;
    readonly lines: readonly string[];
    /** Parsed command metadata alongside unchanged native text; never a physiological conversion. */ readonly value: Value;
}
export interface TrignoQueryValues {
    readonly version: string;
    readonly master: boolean;
    readonly slave: boolean;
    readonly triggers: string;
    readonly backwardsCompatibility: string;
    readonly upsampling: string;
    readonly frameInterval: number;
    readonly maxSamplesEmg: number;
    readonly maxSamplesAux: number;
    readonly endianness: "LITTLE" | "BIG";
    readonly baseSerial: string;
    readonly baseFirmware: string;
}
export interface TrignoSensorValues {
    readonly type: string;
    readonly serial: string;
    readonly firmware: string;
    readonly paired: boolean;
    readonly active: boolean;
    readonly emgChannelCount: number;
    readonly auxChannelCount: number;
    readonly startIndex: number;
    readonly channelCount: number;
    readonly mode: string;
}
export interface TrignoChannelValues {
    readonly gain: number;
    readonly samples: number;
    readonly rate: number;
    readonly units: string;
}
export interface TrignoChannelInfo {
    readonly index: number;
    readonly gain: number;
    readonly nativeSamplesPerFrame: number;
    readonly nativeRateHz: number;
    readonly unit: string;
    readonly raw: Readonly<{
        [Q in TrignoChannelQuery]: TrignoReply<TrignoChannelValues[Q]>;
    }>;
}
export interface TrignoSensorInfo {
    readonly slot: number;
    readonly paired: boolean;
    readonly active?: boolean;
    readonly type?: string;
    readonly serial?: string;
    readonly firmware?: string;
    readonly mode?: string;
    readonly emgChannelCount?: number;
    readonly auxChannelCount?: number;
    /** Zero-based according to dedicated allocation section; raw reply retained owing to an inconsistent appendix example. */ readonly startIndex?: number;
    readonly channels?: readonly TrignoChannelInfo[];
    readonly raw: Readonly<Partial<Record<TrignoSensorQuery, TrignoReply<unknown>>>>;
}
export interface TrignoPortDescriptor {
    readonly port: TrignoPort;
    readonly channelCount: number;
    readonly littleEndian: boolean;
    readonly sampleRateHz: number;
    readonly frameIntervalSeconds: number;
    readonly maxSamplesPerFrame: number;
    readonly clockId: string;
}
export interface TrignoDescriptor {
    readonly source: SourceIdentity;
    readonly greeting: string;
    readonly version: string;
    readonly baseSerial: string;
    readonly baseFirmware: string;
    readonly ports: readonly TrignoPortDescriptor[];
    readonly backwardsCompatibility: string;
    readonly upsampling: string;
    readonly sensors: readonly TrignoSensorInfo[];
    readonly raw: Readonly<Partial<Record<TrignoQuery, TrignoReply<unknown>>>>;
}
export interface TrignoBatch extends TrignoSamples {
    readonly source: SourceIdentity;
    readonly clockId: string;
    readonly descriptor: TrignoDescriptor;
    readonly portDescriptor: TrignoPortDescriptor;
}
export interface TrignoClientOptions {
    readonly source: SourceIdentity;
    /** Explicit whole-base acquisition ownership assertion; no MASTER command or ownership takeover is issued. */
    readonly ownership: "exclusive";
    /** Ports opened before the one shared START;defaults to ['primary']. */ readonly ports?: readonly TrignoPort[];
    /** Exact slots to describe,not a claim that other base channels are absent. Default [] retains all raw port columns without guessed sensor labels. */
    readonly slots?: readonly number[];
    readonly connectControl: (signal: AbortSignal) => TrignoBytePort | Promise<TrignoBytePort>;
    readonly connectData: (port: TrignoPort, signal: AbortSignal) => TrignoBytePort | Promise<TrignoBytePort>;
    /** Legacy data ports require an explicit transported sample rate; modern rates use native maxSamples/frameInterval queries. */
    readonly legacySampleRates?: Readonly<Partial<Record<"legacyPrimary" | "legacyAux", number>>>;
    readonly maxRows?: number;
    readonly maxPendingBlocks?: number;
    readonly maxReplyBytes?: number;
    /** Aggregate setup descriptor/reply budget;default1MiB,maximum8MiB. */ readonly maxMetadataBytes?: number;
    readonly timeoutMs?: number;
    readonly signal?: AbortSignal;
}
export interface TrignoCloseReport {
    /** Exact incomplete final row per owned data port,or null if worker termination prevented inspection. */ readonly trailingBytes: Readonly<Partial<Record<TrignoPort, Uint8Array>>> | null;
    readonly stop: "acknowledged" | "not-started" | "already-stopped" | "failed";
    readonly stopReply?: {
        readonly command: string;
        readonly text: string;
    };
    readonly stopError?: string;
    readonly portReports: readonly {
        readonly port: TrignoPort | "control";
        readonly report: unknown;
    }[];
}
export interface TrignoConnection {
    readonly ready: Promise<TrignoDescriptor>;
    readonly closed: boolean;
    /** Whole-base native START,only after verifying this connection is MASTER. No implicit configuration writes. */
    start(): Promise<TrignoReply>;
    /** Explicit native STOP for this owned acquisition. */
    stop(): Promise<TrignoReply>;
    /** Independent socket/decoder/received-sample clock per configured port; one consumer per port. */ read(port: TrignoPort): Promise<TrignoBatch>;
    query<Q extends TrignoQuery>(query: Q): Promise<TrignoReply<TrignoQueryValues[Q]>>;
    querySensor<Q extends TrignoSensorQuery>(slot: number, query: Q): Promise<TrignoReply<TrignoSensorValues[Q]>>;
    queryChannel<Q extends TrignoChannelQuery>(slot: number, channel: number, query: Q): Promise<TrignoReply<TrignoChannelValues[Q]>>;
    /** No pair/mode/range/bandwidth,trigger,master takeover or QUIT/global-stop-on-unowned-session behavior is added. */
    close(): Promise<TrignoCloseReport>;
}
