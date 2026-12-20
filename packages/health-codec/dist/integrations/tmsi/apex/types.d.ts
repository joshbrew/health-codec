import type { SourceIdentity } from "../../../core/index.js";
import type { TmsiSdkLimits } from "../sdk/types.js";
import type { TMSiDevInfoReport, TMSiDevSamplingCfg, TMSiSampleMetadataHeader, TMSiChannelMetadata, TMSiCyclingStateMetadata, TMSiDevChanRef, TMSiImpedanceMetadata } from "./abi-types.js";
export interface TmsiApexDescriptor {
    readonly info: TMSiDevInfoReport;
    readonly configuration: TMSiDevSamplingCfg;
    readonly header: TMSiSampleMetadataHeader;
    /** Complete native emitted order,including disabled signal rows. ChanIdx is preserved,not SDK's positional i+1 alias. */ readonly channels: readonly TMSiChannelMetadata[];
    readonly cyclingStates: readonly TMSiCyclingStateMetadata[];
    readonly references: readonly TMSiDevChanRef[];
    readonly impedanceChannels: readonly TMSiImpedanceMetadata[];
}
export interface TmsiApexMetadata {
    readonly profile: "tmsi-apex-python-interface-5.3.0.0-c";
    readonly source: Readonly<SourceIdentity>;
    readonly mode: "signal" | "impedance";
    readonly descriptor: TmsiApexDescriptor;
}
interface ChunkBase {
    readonly source: Readonly<SourceIdentity>;
    readonly sequence: number;
    readonly receivedTimeNs: bigint;
    readonly sampleCount: number;
}
export interface TmsiApexSignalChunk extends ChunkBase {
    readonly mode: "signal";
    /** Actual native GetDeviceData tag;stored tag3 is rejected for live acquisition. */ readonly dataType: 1;
    readonly samples: Float32Array;
}
export interface TmsiApexImpedanceChunk extends ChunkBase {
    readonly mode: "impedance";
    readonly recordsPerSet: number;
    /** Original packed six-byte ChanIdx:uint16/Re:int16/Im:int16 records,in sample-major order. */ readonly packedRecords: Uint8Array;
}
export type TmsiApexChunk = TmsiApexSignalChunk | TmsiApexImpedanceChunk;
export interface TmsiApexSignalReading extends TmsiApexSignalChunk {
    readonly metadata: TmsiApexMetadata;
    readonly rows: readonly Float32Array[];
    readonly words: readonly Uint32Array[];
}
export interface TmsiApexImpedanceReading extends TmsiApexImpedanceChunk {
    readonly metadata: TmsiApexMetadata;
    /** Original flat sample-major records. Repeated/reordered/unknown IDs remain;no slot-based relabeling. */
    readonly records: {
        readonly channelIndices: Uint16Array;
        readonly real: Int16Array;
        readonly imaginary: Int16Array;
        readonly knownMetadata: Uint8Array;
    };
}
export type TmsiApexReading = TmsiApexSignalReading | TmsiApexImpedanceReading;
export interface TmsiApexConnection {
    readonly source: Readonly<SourceIdentity>;
    readonly ready: Promise<{
        readonly metadata: TmsiApexMetadata;
    }>;
    readonly closed: boolean;
    read(): Promise<TmsiApexChunk | null>;
    close(): Promise<unknown>;
}
export interface TmsiApexSourceOptions<C extends TmsiApexConnection> extends TmsiSdkLimits {
    readonly source: Readonly<SourceIdentity>;
    readonly connect: (signal: AbortSignal) => C | Promise<C>;
    readonly emptyPollMs?: number;
    readonly maxEmptyPollMs?: number;
}
export interface TmsiApexSignal<M extends string = string> {
    readonly metric: M;
    readonly source: Readonly<SourceIdentity>;
    readonly sequence: number;
    readonly sampleCount: number;
    readonly receivedTimeNs: bigint;
    readonly clock: "host-monotonic-receipt-no-utc";
    readonly unit: "device-native";
    readonly channels: readonly {
        readonly channelIndex: number;
        readonly name: string | null;
        readonly declaredUnit: string | null;
        readonly sampleRateHz: number;
        readonly descriptor: TMSiChannelMetadata;
        readonly values: Float32Array;
        readonly words: Uint32Array;
    }[];
}
export {};
