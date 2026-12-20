import { type SourceIdentity } from "../../../core/index.js";
import { type PullRoute } from "../../../api/pull.js";
import type { ViatomBp2NativeOptions, ViatomBp2Metadata, ViatomBp2FileDownload, ViatomBp2FileOptions, ViatomBp2Close } from "./native-types.js";
import type { ViatomBp2StoredKind, ViatomBp2RecordingOptions, ViatomBp2Recording, ViatomBp2StoredMetadata, ViatomBp2StoredWave, ViatomBp2StoredBloodPressure, ViatomBp2StoredHeartRate } from "./recording-types.js";
export type ViatomBp2RecordingSource = {
    readonly source: SourceIdentity;
} & ({
    readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
    readonly native?: never;
} | {
    readonly open?: never;
    readonly native: Omit<ViatomBp2NativeOptions, "source" | "signal"> & {
        readonly fileName: string;
        readonly download?: Omit<ViatomBp2FileOptions, "signal">;
    };
});
export interface ViatomBp2RecordingAcquisition {
    readonly metadata: ViatomBp2Metadata;
    readonly download: Omit<ViatomBp2FileDownload, "bytes">;
    readonly close: ViatomBp2Close;
}
export type ViatomBp2RecordingDeviceOptions<K extends ViatomBp2StoredKind> = ViatomBp2RecordingOptions<K> & ViatomBp2RecordingSource & {
    readonly batchSamples?: number;
};
type Mapping<K> = {
    readonly heartRate?: true;
    readonly profile?: true;
} & (K extends "ecg" ? {
    readonly ecg?: true;
} : {
    readonly bloodPressure?: true;
});
type Keys<M> = {
    [P in keyof M]-?: undefined extends M[P] ? never : P;
}[keyof M];
export type ViatomBp2RecordingReading<K extends ViatomBp2StoredKind> = {
    readonly source: SourceIdentity;
    readonly metadata: ViatomBp2StoredMetadata<K>;
} & ({
    readonly kind: "bp2-recording-profile";
} | {
    readonly kind: "bp2-recording-data";
    readonly block: ReturnType<ViatomBp2Recording<K>["readBlock"]>;
} | {
    readonly kind: "bp2-recording-heart-rate";
    readonly block: ReturnType<ViatomBp2Recording<K>["readHeartRateBlock"]>;
});
export interface ViatomBp2RecordingConnection<K extends ViatomBp2StoredKind> extends ViatomBp2Recording<K> {
    acquisition(): ViatomBp2RecordingAcquisition | null;
    read(metric: K extends "ecg" ? "ecg" | "heartRate" : "bloodPressure" | "heartRate"): Promise<ViatomBp2RecordingReading<K>>;
}
type Data<P, K extends ViatomBp2StoredKind> = P extends "profile" ? ViatomBp2StoredMetadata<K> : P extends "heartRate" ? ViatomBp2StoredHeartRate : P extends "ecg" ? ViatomBp2StoredWave : ViatomBp2StoredBloodPressure;
type Routes<M, K extends ViatomBp2StoredKind> = {
    readonly [P in Keys<M>]: PullRoute<ViatomBp2RecordingConnection<K>, ViatomBp2RecordingReading<K>> & {
        select(r: ViatomBp2RecordingReading<K>): Data<P, K> | undefined;
    };
};
/** Finite stored ECG/BP and independent summary-HR handles,from host bytes or compact native END+close acquisition.
 * Native download/close completes before exposing a reader. No simultaneous file/live ownership or implicit file selection.
 */
export declare function viatomBp2RecordingDevice<const K extends ViatomBp2StoredKind, const M extends Mapping<K>>(mapping: M & Record<Exclude<keyof M, keyof Mapping<K>>, never>, input: ViatomBp2RecordingDeviceOptions<K>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomBp2RecordingConnection<K>, ViatomBp2RecordingReading<K>, Routes<M, K>>;
export {};
