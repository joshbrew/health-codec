import { type PullRoute } from "../../../api/pull.js";
import type { ViatomEcnOptions, ViatomEcnConnection, ViatomEcnMetadata, ViatomEcnLiveReading, ViatomEcnStateReading, ViatomEcnDiagnosisReading, ViatomEcnWave, ViatomEcnState, ViatomEcnDiagnosis, ViatomEcnStreamOptions, ViatomEcnStreamConnection, ViatomEcnStreamMetadata } from "./types.js";
export interface ViatomEcnMapping {
    readonly ecg?: true;
    readonly activity?: true;
    readonly events?: true;
    readonly profile?: true;
}
type Reading<P> = ViatomEcnLiveReading | ViatomEcnStateReading | ViatomEcnDiagnosisReading | {
    readonly kind: "ecn-profile";
    readonly source: ViatomEcnOptions["source"];
    readonly profile: P;
};
export type ViatomEcnData<K, P = ViatomEcnMetadata> = K extends "ecg" ? ViatomEcnWave : K extends "activity" ? ViatomEcnState : K extends "events" ? ViatomEcnDiagnosis : P;
export type ViatomEcnRoutes<M, C = ViatomEcnConnection, P = ViatomEcnMetadata> = {
    readonly [K in keyof M]: PullRoute<C, Reading<P>> & {
        select(r: Reading<P>): ViatomEcnData<K, P> | undefined;
    };
};
/** Selected readonly common getters and full native .api.connection(); one exclusive demand cursor. */
export declare function viatomEcnDevice<const M extends ViatomEcnMapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomEcnMapping>, never>, input: Omit<ViatomEcnOptions, "signal">): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomEcnConnection, Reading<ViatomEcnMetadata>, ViatomEcnRoutes<M, ViatomEcnConnection, ViatomEcnMetadata>>;
/** Explicit stream profile: common ECG/activity consume the bounded native FIFO; optional startup commands are opt-in. */
export declare function viatomEcnStreamDevice<const M extends ViatomEcnMapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomEcnMapping>, never>, input: Omit<ViatomEcnStreamOptions, "signal">): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomEcnStreamConnection, Reading<ViatomEcnStreamMetadata>, ViatomEcnRoutes<M, ViatomEcnStreamConnection, ViatomEcnStreamMetadata>>;
export {};
