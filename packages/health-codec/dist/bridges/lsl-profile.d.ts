import type { SourceIdentity } from "../core/index.js";
import type { PullConnection } from "../api/pull.js";
import type { BridgeBatch, BridgeDescriptor, LslDescriptor, LslFloat32Batch, LslStringBatch, LslInt32Batch, LslDouble64Batch } from "./types.js";
/** Internal shared contract for explicit vendor publisher profiles, not a second LSL backend. */
export interface LslProfileConnection extends PullConnection {
    readonly source: SourceIdentity;
    readonly ready: Promise<{
        readonly descriptors: readonly BridgeDescriptor[];
    }>;
    read(): Promise<BridgeBatch | null>;
}
export type LslProfileCode = "ownership" | "format" | "capacity" | "sequence" | "metadata";
type Failure = (code: LslProfileCode) => Error;
/** Shared bounded source/XML envelope. Each vendor owns its required scalar/channel fields and their semantics.
 * Known scalars/containers are unique; channel fields stay grouped per row, so missing values cannot shift into another row.
 * Unknown extensions survive in original XML. No namespaces, attributes, DTD/schema execution or external entity/network access. */
export declare function readLslProfile(input: LslDescriptor, expected: {
    readonly uid: string;
    readonly sourceId?: string;
    readonly descFields: readonly string[];
    readonly channelFields: readonly string[];
    readonly type?: string;
    readonly format?: "float32" | "double64" | "string" | "int32";
    /** When a publisher has no declared per-channel schema, validate these fields if present without inventing absent labels/units. */
    readonly optionalChannelFields?: readonly string[];
    /** Explicit irregular publisher. Regular profiles still require a positive nominal rate. */
    readonly irregular?: boolean;
    readonly channelNameField?: "label" | "name";
    /** Number of XML rows, when a publisher advertises additional non-transmitted rows. */
    readonly metadataRows?: number | "optional";
}, error: Failure): Promise<{
    readonly descriptor: Readonly<LslDescriptor>;
    readonly desc: Readonly<Record<string, string>>;
    readonly channels: readonly Readonly<Record<string, string>>[];
}>;
/** Single-use ownership across all checked profiles. A borrowed inlet is rejected before the common lifecycle can close it. */
export declare function claimLslProfile(connection: LslProfileConnection, error: Failure): void;
interface LslSnapshotExpected {
    readonly source: Readonly<SourceIdentity>;
    readonly descriptor: Readonly<LslDescriptor>;
    readonly sequence?: number;
    readonly maxSamples: number;
    readonly maxValues: number;
    /** Buffers count their whole backing storage; string arrays count8bytes per slot plus2 per UTF16 code unit. */
    readonly maxRetainedBytes: number;
}
/** One canonical sample/clock/queue/source check and owned copy for profile adapters.
 * All native rows survive. Projected views share these owned arrays; receiver DSP is rejected rather than stripped. */
export declare function snapshotLslBatch(input: BridgeBatch, expected: LslSnapshotExpected & {
    readonly format: "double64";
}, error: Failure): LslDouble64Batch;
export declare function snapshotLslBatch(input: BridgeBatch, expected: LslSnapshotExpected & {
    readonly format: "int32";
}, error: Failure): LslInt32Batch;
export declare function snapshotLslBatch(input: BridgeBatch, expected: LslSnapshotExpected & {
    readonly format: "string";
}, error: Failure): LslStringBatch;
export declare function snapshotLslBatch(input: BridgeBatch, expected: LslSnapshotExpected & {
    readonly format?: "float32";
}, error: Failure): LslFloat32Batch;
export {};
