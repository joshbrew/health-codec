import { type SourceIdentity } from "../../../core/index.js";
import { type PullRoute } from "../../../api/pull.js";
import type { ViatomA5FileOptions, ViatomA5FileDownload } from "../file-transfer.js";
import type { ViatomBp2StoredKind, ViatomBp2StoredWave, ViatomBp2StoredBloodPressure, ViatomBp2StoredHeartRate } from "../bp2/recording-types.js";
import type { ViatomBp2wNativeOptions, ViatomBp2wRecordingOptions, ViatomBp2wRecording, ViatomBp2wStoredMetadata, ViatomBp2wMetadata, ViatomBp2wConnection } from "./types.js";
type Mapping<K> = {
    readonly heartRate?: true;
    readonly profile?: true;
} & (K extends "ecg" ? {
    readonly ecg?: true;
} : {
    readonly bloodPressure?: true;
});
export type ViatomBp2wRecordingDeviceOptions<K extends ViatomBp2StoredKind> = ViatomBp2wRecordingOptions<K> & {
    readonly source: SourceIdentity;
    readonly batchSamples?: number;
} & ({
    readonly bytes: Uint8Array;
    readonly native?: never;
} | {
    readonly bytes?: never;
    readonly native: Omit<ViatomBp2wNativeOptions, "source" | "signal"> & {
        readonly fileName: string;
        readonly download?: Omit<ViatomA5FileOptions<"bp2w">, "signal">;
    };
});
export interface ViatomBp2wAcquisition {
    readonly metadata: ViatomBp2wMetadata;
    readonly download: Omit<ViatomA5FileDownload<"bp2w">, "bytes">;
    readonly close: Awaited<ReturnType<ViatomBp2wConnection["close"]>>;
}
type Reading<K extends ViatomBp2StoredKind> = {
    readonly source: SourceIdentity;
    readonly metadata: ViatomBp2wStoredMetadata<K>;
} & ({
    readonly kind: "profile";
    readonly done: true;
} | {
    readonly kind: "data";
    readonly block: ReturnType<ViatomBp2wRecording<K>["readBlock"]>;
    readonly done: boolean;
} | {
    readonly kind: "heartRate";
    readonly block: ReturnType<ViatomBp2wRecording<K>["readHeartRateBlock"]>;
    readonly done: true;
});
export interface ViatomBp2wRecordingConnection<K extends ViatomBp2StoredKind> extends ViatomBp2wRecording<K> {
    acquisition(): ViatomBp2wAcquisition | null;
}
type Keys<M> = {
    [P in keyof M]-?: undefined extends M[P] ? never : P;
}[keyof M];
type Data<P, K extends ViatomBp2StoredKind> = P extends "profile" ? ViatomBp2wStoredMetadata<K> : P extends "ecg" ? ViatomBp2StoredWave : P extends "heartRate" ? ViatomBp2StoredHeartRate : ViatomBp2StoredBloodPressure;
type Routes<M, K extends ViatomBp2StoredKind> = {
    readonly [P in Keys<M>]: PullRoute<ViatomBp2wRecordingConnection<K>, Reading<K>> & {
        select(r: Reading<K>): Data<P, K> | undefined;
    };
};
/** Finite native BP/ECG recording handles. Select provided bytes or a pinned native file acquisition.
 * Native F4 and acknowledged link close complete before exposing the parser. Summary HR uses a separate cursor,not a continuous trace.
 */
export declare function viatomBp2wRecordingDevice<const K extends ViatomBp2StoredKind, const M extends Mapping<K>>(mapping: M & Record<Exclude<keyof M, keyof Mapping<K>>, never>, input: ViatomBp2wRecordingDeviceOptions<K>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomBp2wRecordingConnection<K>, Reading<K>, Routes<M, K>>;
export {};
