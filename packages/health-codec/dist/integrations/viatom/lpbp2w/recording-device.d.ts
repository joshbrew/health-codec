import { type PullRoute } from "../../../api/pull.js";
import type { ViatomBp2StoredWave, ViatomBp2StoredHeartRate } from "../bp2/recording-types.js";
import { type ViatomLpBp2wInput, type ViatomLpBp2wAcquisition } from "./acquisition.js";
import type { ViatomLpBp2wRecordingOptions, ViatomLpBp2wRecording, ViatomLpBp2wStoredMetadata } from "./types.js";
export type ViatomLpBp2wRecordingDeviceOptions = ViatomLpBp2wRecordingOptions & ViatomLpBp2wInput & {
    readonly batchSamples?: number;
};
export interface ViatomLpBp2wRecordingConnection extends ViatomLpBp2wRecording {
    acquisition(): ViatomLpBp2wAcquisition | null;
}
type Mapping = {
    readonly ecg?: true;
    readonly heartRate?: true;
    readonly profile?: true;
};
type Keys<M> = {
    [P in keyof M]-?: undefined extends M[P] ? never : P;
}[keyof M];
type Reading = {
    readonly source: ViatomLpBp2wInput["source"];
    readonly metadata: ViatomLpBp2wStoredMetadata;
} & ({
    readonly kind: "profile";
    readonly done: true;
} | {
    readonly kind: "ecg";
    readonly block: ReturnType<ViatomLpBp2wRecording["readBlock"]>;
    readonly done: boolean;
} | {
    readonly kind: "heartRate";
    readonly block: ReturnType<ViatomLpBp2wRecording["readHeartRateBlock"]>;
    readonly done: true;
});
type Data<K> = K extends "ecg" ? ViatomBp2StoredWave : K extends "heartRate" ? ViatomBp2StoredHeartRate : ViatomLpBp2wStoredMetadata;
type Routes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomLpBp2wRecordingConnection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Finite UID-pinned125Hz ECG and one summary HR. Bytes or selected native filename;one acquisition per start.
 * .api.connection() exposes original bytes,header,summary,cursors and native acquisition/close receipts.
 */
export declare function viatomLpBp2wRecordingDevice<const M extends Mapping>(mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>, input: ViatomLpBp2wRecordingDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomLpBp2wRecordingConnection, Reading, Routes<M>>;
export {};
