import type { SourceIdentity } from "../../../core/index.js";
import type { TmsiSdkLimits, TmsiSdkSelection } from "../sdk/types.js";
import type { TMSiDevStatReport, TMSiDevGetConfig, TMSiDevChDesc } from "./abi-types.js";
/** Exact packed C descriptor snapshot. All fixed strings remain bytes;no settings mutation or source-clock inference. */
export interface TmsiSagaDescriptor {
    readonly status: TMSiDevStatReport;
    readonly configuration: TMSiDevGetConfig;
    /** Full device order,including disabled rows. Native data emits the active subset for the requested mode. */ readonly channels: readonly TMSiDevChDesc[];
}
export interface TmsiSagaMetadata {
    readonly profile: "tmsi-saga-python-interface-5.3.0.0-c";
    readonly source: Readonly<SourceIdentity>;
    readonly mode: "signal" | "impedance";
    readonly descriptor: TmsiSagaDescriptor;
    /** Exact ordered indices into descriptor.channels;these are data rows,not inferred labels. */ readonly activeChannelIndices: readonly number[];
}
export interface TmsiSagaChunk {
    readonly source: Readonly<SourceIdentity>;
    readonly sequence: number;
    readonly receivedTimeNs: bigint;
    readonly sampleCount: number;
    /** C API:1signal,2impedance,3stored-recording. This live route accepts1/2 only. */ readonly dataType: 1 | 2;
    /** Original C sample-major float storage,including status/counter bit patterns. No SDK-Python conversion or overflow replacement. */ readonly samples: Float32Array;
}
export interface TmsiSagaReading extends TmsiSagaChunk {
    readonly metadata: Readonly<TmsiSagaMetadata>;
    readonly rows: readonly Float32Array[];
    /** Word views share the owned row buffers. Integer-format counters/statuses keep all32 original bits,including NaN float encodings. */ readonly words: readonly Uint32Array[];
}
export interface TmsiSagaConnection {
    readonly source: Readonly<SourceIdentity>;
    readonly ready: Promise<{
        readonly metadata: TmsiSagaMetadata;
    }>;
    readonly closed: boolean;
    read(): Promise<TmsiSagaChunk | null>;
    close(): Promise<unknown>;
}
export interface TmsiSagaSourceOptions<C extends TmsiSagaConnection> extends TmsiSdkLimits {
    readonly source: Readonly<SourceIdentity>;
    readonly connect: (signal: AbortSignal) => C | Promise<C>;
    readonly emptyPollMs?: number;
    readonly maxEmptyPollMs?: number;
}
export interface TmsiSagaSignal<M extends keyof TmsiSdkSelection = keyof TmsiSdkSelection> {
    readonly metric: M;
    readonly source: Readonly<SourceIdentity>;
    readonly sequence: number;
    readonly sampleCount: number;
    readonly receivedTimeNs: bigint;
    readonly clock: "host-monotonic-receipt-no-utc";
    /** C API documentation and Python exponent/sensor conversions are distinct stages. No extra scaling or guessed physical unit here. */ readonly unit: "device-native";
    readonly channels: readonly {
        readonly channelIndex: number;
        readonly name: string | null;
        /** Original descriptor text,not a claim that raw C floats have undergone the Python conversion. */ readonly declaredUnit: string | null;
        readonly sampleRateHz: number;
        readonly descriptor: TMSiDevChDesc;
        readonly values: Float32Array;
        readonly words: Uint32Array;
    }[];
}
