import { type PullRoute } from "../../../api/pull.js";
import { type ViatomBp3Input, type ViatomBp3Acquisition } from "./acquisition.js";
import type { ViatomBp3RecordingOptions, ViatomBp3RecordingKind, ViatomBp3Recording, ViatomBp3StoredMetadata, ViatomBp3EcgWave, ViatomBp3PressureWave } from "./types.js";
export type ViatomBp3RecordingDeviceOptions<K extends ViatomBp3RecordingKind> = ViatomBp3RecordingOptions<K> & ViatomBp3Input & {
    readonly batchSamples?: number;
};
export interface ViatomBp3RecordingConnection<K extends ViatomBp3RecordingKind> extends ViatomBp3Recording<K> {
    acquisition(): ViatomBp3Acquisition | null;
}
type Mapping<K> = {
    readonly profile?: true;
} & (K extends "ecg" ? {
    readonly ecg?: true;
} : {
    readonly pressure?: true;
});
type Keys<M> = {
    [P in keyof M]-?: undefined extends M[P] ? never : P;
}[keyof M];
type Reading<K extends ViatomBp3RecordingKind> = {
    readonly source: ViatomBp3Input["source"];
    readonly metadata: ViatomBp3StoredMetadata<K>;
} & ({
    readonly kind: "profile";
    readonly done: true;
} | {
    readonly kind: "data";
    readonly block: ReturnType<ViatomBp3Recording<K>["readBlock"]>;
    readonly done: boolean;
});
type Data<P, K extends ViatomBp3RecordingKind> = P extends "profile" ? ViatomBp3StoredMetadata<K> : K extends "ecg" ? ViatomBp3EcgWave : ViatomBp3PressureWave;
type Routes<M, K extends ViatomBp3RecordingKind> = {
    readonly [P in Keys<M>]: PullRoute<ViatomBp3RecordingConnection<K>, Reading<K>> & {
        select(r: Reading<K>): Data<P, K> | undefined;
    };
};
/** Finite BP3 ECG10 or pressure138 files,provided bytes or compact native known-name download.
 * Headers have no UID;authorized caller index context is retained and its native time checked before exposure.
 * No summary-HR getter is invented for an ECG file containing only waveform samples.
 */
export declare function viatomBp3RecordingDevice<const K extends ViatomBp3RecordingKind, const M extends Mapping<K>>(mapping: M & Record<Exclude<keyof M, keyof Mapping<K>>, never>, input: ViatomBp3RecordingDeviceOptions<K>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomBp3RecordingConnection<K>, Reading<K>, Routes<M, K>>;
export {};
