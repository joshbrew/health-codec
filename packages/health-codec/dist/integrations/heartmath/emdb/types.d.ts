import type { BinaryFileSource } from "../../../files/binary.js";
import type { OwnedFileInput } from "../../../files/owned-input.js";
import type { SourceIdentity } from "../../../core/index.js";
/** SQLite signed64 value. number is admitted only when safe;bigint retains the original exact integer. */
export type EmWaveSqlInteger = number | bigint;
/** Raw selected native BLOB,immutable Blob or existing bounded range source;null is distinct from an empty BLOB. */
export type EmWaveBlob = Uint8Array | Blob | BinaryFileSource | null;
export type EmWaveOpaqueScalar = number | bigint | string;
/** Unknown/placeholder SQL fields retain their actual scalar storage class or uninterpreted BLOB. */
export type EmWaveOpaqueValue = EmWaveBlob | EmWaveOpaqueScalar;
export interface EmWavePrimaryMetadata {
    readonly TestRecID: EmWaveSqlInteger;
    readonly ClientRecID: EmWaveSqlInteger;
    readonly DateCreated: EmWaveSqlInteger | null;
    readonly LastModified: EmWaveSqlInteger | null;
    readonly Title: string | null;
    readonly Comment: string | null;
    readonly CoreModuleVersion: string | null;
    readonly SensorVersion: string | null;
    readonly ChallengeLevel: EmWaveSqlInteger | null;
    readonly PulseStartTime: EmWaveSqlInteger | null;
    readonly PulseEndTime: EmWaveSqlInteger | null;
    readonly IBIStartTime: EmWaveSqlInteger | null;
    readonly IBIEndTime: EmWaveSqlInteger | null;
    readonly ZoneEPStartTime: EmWaveSqlInteger | null;
    readonly ZoneEPEndTime: EmWaveSqlInteger | null;
    /** Original field;unknown rate/interval/unit semantics are not inferred. */ readonly PulseIntervalTime: number | null;
    readonly IBIIntervalTime: number | null;
    readonly EntrainmentIntervalTime: number | null;
    readonly PctMedium: number | null;
    readonly PctHigh: number | null;
    /** Selected version9 source contract:0big endian,1little endian. Original SQL integer representation retained. */ readonly Endian: 0 | 1 | 0n | 1n;
    readonly e2Starttime: EmWaveSqlInteger | null;
    readonly e2DevID: string | null;
    readonly e2FWVer: string | null;
}
/** Exact selected PrimaryData column set. No Client/account table fields or arbitrary JSON-export schema. */
export interface EmWavePrimaryData extends EmWavePrimaryMetadata {
    readonly Pulse: EmWaveBlob;
    readonly SampledIBI: EmWaveBlob;
    readonly LiveIBI: EmWaveBlob;
    readonly ArtifactFlag: EmWaveBlob;
    readonly AccumZoneScore: EmWaveBlob;
    readonly ZoneScore: EmWaveBlob;
    readonly EntrainmentParameter: EmWaveBlob;
    readonly Free2: EmWaveOpaqueValue;
    readonly Free3: EmWaveOpaqueValue;
    readonly Tags: EmWaveOpaqueValue;
    readonly PowerSpectrum: EmWaveOpaqueValue;
}
export type EmWaveInt32Field = "LiveIBI" | "SampledIBI" | "ArtifactFlag" | "AccumZoneScore" | "ZoneScore" | "EntrainmentParameter";
export type EmWaveOpaqueField = "Free2" | "Free3" | "Tags" | "PowerSpectrum";
export type EmWaveBlobField = "Pulse" | EmWaveInt32Field | EmWaveOpaqueField;
export interface EmWaveRangeRequest {
    readonly field: EmWaveBlobField;
    readonly offset: number;
    readonly length: number;
}
export interface EmWaveSessionInput {
    /** Actual host-observed VersionTable value,checked against9. This decoder does not inspect SQLite file bytes. */
    readonly databaseVersion: EmWaveSqlInteger;
    readonly row: EmWavePrimaryData;
    /** Optional host bulk I/O optimization:one result per request,in exact order/length. Does not define a second wire protocol.
     * Return owned bounded bytes. No call occurs until requested by a consumer;the individual sources remain usable for native byte reads.
     */
    readonly readBatch?: (requests: readonly EmWaveRangeRequest[], signal?: AbortSignal) => Promise<readonly Uint8Array[]>;
}
export interface EmWaveExpectedSession {
    /** Native session/client pins selected by the host. Attribution/permission is not inferred from these IDs. */
    readonly testRecId: EmWaveSqlInteger;
    readonly clientRecId: EmWaveSqlInteger;
    readonly endian?: 0 | 1;
}
export interface EmWaveSessionReadOptions {
    readonly expected: EmWaveExpectedSession;
    /** Default256,max65536 numeric elements per field per batch;opaque BLOBs use up to4*blockElements bytes. */ readonly blockElements?: number;
    /** Default64MiB,max8GiB sum of native BLOB lengths;range sources stay lazy. */ readonly maxSessionBytes?: number;
    /** Default64MiB,max256MiB;unique retained source backing buffers plus owned memory snapshots before any copying. */ readonly maxMemoryBytes?: number;
    /** Default1MiB,max16MiB;combined raw/decoded block payload and separate returned-source backing allocation cap. */ readonly maxBlockBytes?: number;
    /** Default32768,max262144 UTF8 metadata text bytes. */ readonly maxMetadataBytes?: number;
    readonly signal?: AbortSignal;
}
export interface EmWaveSessionMetadata {
    readonly databaseVersion: 9;
    readonly nativeVersion: EmWaveSqlInteger;
    readonly native: Readonly<EmWavePrimaryMetadata>;
    readonly byteOrder: "big" | "little";
    /** Null remains native SQL NULL;zero is an empty BLOB. No track alignment is implied by equal lengths. */
    readonly fields: Readonly<Record<EmWaveBlobField, {
        readonly storage: "blob";
        readonly bytes: number;
        readonly count: number | null;
    } | {
        readonly storage: "scalar";
        readonly value: EmWaveOpaqueScalar;
    } | null>>;
}
export interface EmWaveWordTrack<V extends Int32Array | Uint16Array, F extends EmWaveBlobField> {
    readonly field: F;
    readonly firstIndex: number;
    readonly totalCount: number;
    readonly bytes: Uint8Array;
    /** Native signed32/unsigned16 words;zero,negative,flag and sentinel values retained. No EP/score scaling. */ readonly values: V;
}
export interface EmWaveOpaqueTrack<F extends EmWaveOpaqueField> {
    readonly field: F;
    readonly storage: "blob";
    readonly byteOffset: number;
    readonly totalBytes: number;
    readonly bytes: Uint8Array;
}
export type EmWaveTracks = {
    readonly Pulse: EmWaveWordTrack<Uint16Array, "Pulse"> | null;
} & {
    readonly [K in EmWaveInt32Field]: EmWaveWordTrack<Int32Array, K> | null;
} & {
    readonly [K in EmWaveOpaqueField]: EmWaveOpaqueTrack<K> | {
        readonly field: K;
        readonly storage: "scalar";
        readonly value: EmWaveOpaqueScalar;
    } | null;
};
export interface EmWaveSessionBlock {
    readonly tracks: EmWaveTracks;
    readonly done: boolean;
}
export interface EmWaveSessionFile {
    readonly metadata: EmWaveSessionMetadata;
    /** One finite demand-driven cursor. Invalid/failed pulls permanently fence this cursor;no partial block is published. */
    read(): Promise<EmWaveSessionBlock>;
    /** Owned original field bytes,limited to maxBlockBytes and exclusive with read(). */
    readBytes(field: EmWaveBlobField, offset: number, length: number): Promise<Uint8Array>;
}
export interface EmWaveReading extends EmWaveSessionBlock {
    readonly source: Readonly<SourceIdentity>;
    readonly metadata: EmWaveSessionMetadata;
    /** Base identity only;each field has its own index domain,not a shared sample or UTC clock. */ readonly clockId: string;
}
export interface EmWaveIbiProjection<F extends "LiveIBI" | "SampledIBI"> {
    readonly native: EmWaveWordTrack<Int32Array, F> | null;
    readonly provenance: F extends "LiveIBI" ? "per-beat" : "uniformly-sampled";
    /** Host assertion only;null means unknown. Original words remain unchanged. */ readonly unit: "ms" | null;
    readonly clockId: string;
    readonly timing: "native-index-no-utc-no-cumulative-beat-times";
}
export interface EmWaveHrvData {
    readonly liveIbi: EmWaveIbiProjection<"LiveIBI">;
    readonly sampledIbi: EmWaveIbiProjection<"SampledIBI"> & {
        /** Explicit host assertion for this exact stored session,not inferred from duration/array length/IBIIntervalTime. */ readonly sampleRateHz: number | null;
    };
    readonly done: boolean;
}
export interface EmWavePulseData {
    readonly native: EmWaveWordTrack<Uint16Array, "Pulse">;
    readonly unit: null;
    readonly sampleRateHz: null;
    readonly clockId: string;
    readonly timing: "native-index-no-utc";
    readonly done: boolean;
}
export interface EmWaveConnection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    metadata(): EmWaveSessionMetadata;
    read(): Promise<EmWaveReading>;
    readBytes(field: EmWaveBlobField, offset: number, length: number): Promise<Uint8Array>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export interface EmWaveOwnedInput extends OwnedFileInput<EmWaveSessionInput> {
}
export interface EmWaveDeviceOptions<Input, P extends boolean = false> {
    readonly source: SourceIdentity;
    readonly parser: Omit<EmWaveSessionReadOptions, "signal">;
    readonly open: (input: Input, signal: AbortSignal) => EmWaveOwnedInput | Promise<EmWaveOwnedInput>;
    readonly ibiUnit: "ms" | null;
    readonly sampledIbiRateHz: number | null;
    /** Only true exposes getPpg();readiness then requires nonnull native Pulse. Does not establish physical PPG availability/calibration. */ readonly ppg?: P;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
}
