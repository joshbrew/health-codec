import type { SourceIdentity } from "../../core/index.js";
import type { BridgeBatch, LslFloat32Batch, BridgeDescriptor, LslDescriptor } from "../../bridges/types.js";
import type { PullConnection } from "../../api/pull.js";
/** This profile describes the pinned vendor-linked dsi2lsl publisher, not a direct headset transport. */
export interface DsiChannelSelection {
    readonly key: string;
    readonly label: string;
}
export interface DsiTriggerSelection extends DsiChannelSelection {
    /** Host-verified native trigger width. DSI models use four or eight bits; never guessed from the stream name. */
    readonly bits: 4 | 8;
}
export interface DsiConfig {
    /** An observed exact live LSL UID; never a model name or the publisher's random source_id. */
    readonly uid: string;
    /** Explicit electrode/montage rows to expose as EEG. All other native rows remain in raw.batch. */
    readonly eeg: readonly DsiChannelSelection[];
    /** Only an explicitly verified TRG row enables getEvents. Each nonzero sample is preserved as an event;
     * there is no inferred edge detection, debounce, hardware latency correction or trigger output. */
    readonly triggers?: readonly DsiTriggerSelection[];
}
export interface DsiLslConnection extends PullConnection {
    readonly source: SourceIdentity;
    readonly ready: Promise<{
        readonly descriptors: readonly BridgeDescriptor[];
    }>;
    read(): Promise<BridgeBatch | null>;
}
export interface DsiDeviceOptions<Input, Connection extends DsiLslConnection> {
    /** Host-owned inlet/gateway. The common lifecycle closes it on abort, validation failure and disconnect. */
    readonly connect: (input: Input, signal: AbortSignal) => Connection | Promise<Connection>;
    readonly emptyPollMs?: number;
    readonly maxEmptyPollMs?: number;
    /** Default 4096; maximum65536 samples per pull. */ readonly maxSamples?: number;
    /** Aggregate source values, default262144; maximum1048576. */ readonly maxValues?: number;
    /** Maximum canonical nonzero trigger events per pull, default4096; maximum65536. Overflow fails visibly. */ readonly maxEvents?: number;
    /** Aggregate retained input buffers and owned output, each bounded separately; default8MiB, maximum64MiB. */ readonly maxRetainedBytes?: number;
}
export declare class DsiError extends Error {
    readonly code: "input" | "metadata" | "ownership" | "format" | "capacity" | "sequence";
    constructor(code: "input" | "metadata" | "ownership" | "format" | "capacity" | "sequence");
}
export interface DsiMetadata {
    readonly profile: "dsi2lsl-2020";
    readonly manufacturer: "WearableSensing";
    /** Advertised publisher reference, without reconstructing the full per-channel montage. */ readonly reference: string;
    /** Exact checked stream descriptor and original XML. It cannot attest wearer, serial number or physical model. */
    readonly descriptor: Readonly<LslDescriptor>;
    readonly clock: "publisher-push-time-no-utc";
    readonly processing: "publisher-montage-and-filtering-not-reversed";
}
export interface DsiChannel {
    readonly key: string;
    readonly label: string;
    readonly unit: "microvolts";
    /** Owned source float32 values; no conversion or new filtering. */ readonly values: Float32Array;
}
export interface DsiEeg {
    readonly source: Readonly<SourceIdentity>;
    readonly streamId: string;
    readonly sequence: number;
    readonly sampleRateHz: number;
    readonly clockId: string;
    readonly timestamps: Float64Array;
    readonly channels: readonly DsiChannel[];
    readonly dsi: DsiMetadata;
}
export interface DsiReading {
    /** Owned unedited field/value snapshot; all original rows and queue diagnostics remain available. */
    readonly batch: LslFloat32Batch;
    readonly dsi: DsiMetadata;
}
