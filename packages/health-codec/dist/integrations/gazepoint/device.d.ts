import { type PullDeviceDefinition } from "../../api/pull.js";
import type { HealthEvent } from "../../api/types.js";
import { type GazepointBatch, type GazepointConnection, type GazepointOptions, type GazepointRecord, type GazepointStreamField } from "./types.js";
export declare const gazepointGazeKeys: readonly ["FPOGX", "FPOGY", "FPOGS", "FPOGD", "FPOGID", "FPOGV", "LPOGX", "LPOGY", "LPOGV", "RPOGX", "RPOGY", "RPOGV", "BPOGX", "BPOGY", "BPOGV", "APOGX", "APOGY", "APOGV"];
export declare const gazepointPupilKeys: readonly ["LPCX", "LPCY", "LPD", "LPS", "LPV", "RPCX", "RPCY", "RPD", "RPS", "RPV", "LEYEX", "LEYEY", "LEYEZ", "LPUPILD", "LPUPILV", "REYEX", "REYEY", "REYEZ", "RPUPILD", "RPUPILV", "LPMM", "LPMMV", "RPMM", "RPMMV"];
export type GazepointMetric = "gaze" | "pupil" | "events" | "heartRate" | "eda";
/** Host-selected extra native fields. These are not enabled unless explicitly requested. */
export interface GazepointDeviceOptions extends Omit<GazepointOptions, "signal"> {
    readonly fields?: readonly GazepointStreamField[];
}
export interface GazepointDataMap {
    /** Native keys and flags. POG positions=screen fractions; FPOGS/FPOGD=seconds. No filtering/clamping. */ gaze: Pick<GazepointRecord, (typeof gazepointGazeKeys)[number]>;
    /** Native keys: LPD/RPD=pixels; LPUPILD/RPUPILD and eye XYZ=meters; center coordinates=camera fractions; scale=unitless. */ pupil: Pick<GazepointRecord, (typeof gazepointPupilKeys)[number]>;
    /** Canonical application events; complete source calibration/USER details stay in raw.message. */ events: readonly HealthEvent[];
    /** Native integer HR bpm, HRV validity, and optional explicitly enabled unitless HRP. No variability/ECG/PPG inference. */
    heartRate: Pick<GazepointRecord, "HR" | "HRV" | "HRP">;
    /** Native skin resistance GSR in ohms and GSRV validity, not microsiemens. */
    eda: Pick<GazepointRecord, "GSR" | "GSRV">;
}
type Routes<M extends readonly GazepointMetric[]> = {
    readonly [K in M[number]]: {
        readonly read: (c: GazepointConnection) => Promise<GazepointBatch>;
        readonly select: (b: GazepointBatch) => GazepointDataMap[K] | undefined;
    };
};
/** Selected common getters; setup is host-pinned and cannot retarget device/person/port.
 * Enables requested native fields plus counter/TIME/TIME_TICK, then streaming. Does not calibrate or alter screen/cursor/window settings.
 * Each getter consumes a different next native message. For synchronized gaze+pupil, read once via .api.connection().read().
 * Select heartRate/eda for native biometrics; fields explicitly enables other supported records.
 * HRV is validity, GSR is ohms, and HRP remains a unitless native waveform. Full records stay on .api.connection().read().
 */
export declare function gazepointDevice<const M extends readonly GazepointMetric[]>(metrics: M, input: GazepointDeviceOptions): PullDeviceDefinition<Record<string, never>, GazepointConnection, GazepointBatch, Routes<M>>;
export {};
