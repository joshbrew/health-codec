import type { TobiiProIdentity, TobiiProPoint2, TobiiProPoint3, TobiiProTimestamp } from "./types.js";
/** Trusted-host grants. Empty by default;availability does not imply authorization or device capability. */
export type TobiiProControl = "configuration" | "calibration" | "licenses";
export type TobiiProCalibrationMode = "screen" | "monocular";
export type TobiiProSelectedEye = "selected_eye_left" | "selected_eye_right" | "selected_eye_both";
export type TobiiProCalibrationStatus = "calibration_status_failure" | "calibration_status_success" | "calibration_status_success_left_eye" | "calibration_status_success_right_eye";
export type TobiiProCalibrationValidity = "validity_invalid_and_not_used" | "validity_valid_but_not_used" | "validity_valid_and_used";
/** Three SDK input corners in native UCS millimeters. No rectangle/axis repair or screen pixel conversion. */
export interface TobiiProDisplayAreaInput {
    readonly bottom_left: TobiiProPoint3;
    readonly top_left: TobiiProPoint3;
    readonly top_right: TobiiProPoint3;
}
/** Complete SDK DisplayArea properties,including SDK-computed corner/dimensions,not our inferred geometry. */
export interface TobiiProDisplayArea extends TobiiProDisplayAreaInput {
    readonly bottom_right: TobiiProPoint3;
    readonly width: number;
    readonly height: number;
}
export interface TobiiProCalibrationEye {
    readonly position_on_display_area: TobiiProPoint2;
    /** Native use/validity result;invalid coordinates/NaN remain available. */ readonly validity: TobiiProCalibrationValidity;
}
export interface TobiiProCalibrationSample {
    readonly left_eye: TobiiProCalibrationEye;
    readonly right_eye: TobiiProCalibrationEye;
}
export interface TobiiProCalibrationPoint {
    readonly position_on_display_area: TobiiProPoint2;
    readonly calibration_samples: readonly TobiiProCalibrationSample[];
}
export interface TobiiProCalibrationResult {
    /** A native failure status is a returned result,not an automatic retry or fabricated success. */ readonly status: TobiiProCalibrationStatus;
    readonly calibration_points: readonly TobiiProCalibrationPoint[];
}
export interface TobiiProFailedLicense {
    /** Original public LicenseKey property tree;handle as caller-owned data,not a log message. */ readonly license_key: {
        readonly key_string: Uint8Array;
    };
    readonly validation_result: TobiiProLicenseValidationResult;
}
export type TobiiProLicenseValidationResult = "license_tampered" | "license_invalid_application_signature" | "license_nonsigned_application" | "license_expired" | "license_premature" | "license_invalid_process_name" | "license_invalid_serial_number" | "license_invalid_model" | "license_unknown_error" | (string & {});
export type TobiiProCalibrationTarget = {
    readonly x: number;
    readonly y: number;
    readonly eye?: never;
} | {
    readonly x: number;
    readonly y: number;
    readonly eye: TobiiProSelectedEye;
};
export interface TobiiProCalibration {
    /** Explicitly enters one owned SDK calibration mode. Requires calibration grant and corresponding capability. */
    enter(mode: TobiiProCalibrationMode): Promise<void>;
    /** Normalized finite target coordinates0..1. Monocular mode requires eye;screen mode rejects it. Caller presents/settles the target. */
    collect(target: TobiiProCalibrationTarget): Promise<TobiiProCalibrationStatus>;
    discard(target: TobiiProCalibrationTarget): Promise<void>;
    /** SDK compute_and_apply;may change active calibration. Preserves all returned points/both-eye samples/status. No retry/default points/quality threshold. */
    computeAndApply(): Promise<TobiiProCalibrationResult>;
    /** Acknowledged leave of this session's owned calibration. Repeated/inactive leave rejects;close cleans up an active mode once. */
    leave(): Promise<void>;
}
export interface TobiiProControls {
    getSystemTimeStamp(): Promise<TobiiProTimestamp>;
    getAllGazeOutputFrequencies(): Promise<readonly number[]>;
    getGazeOutputFrequency(): Promise<number>;
    setGazeOutputFrequency(hz: number): Promise<void>;
    getAllEyeTrackingModes(): Promise<readonly string[]>;
    getEyeTrackingMode(): Promise<string>;
    setEyeTrackingMode(mode: string): Promise<void>;
    getDisplayArea(): Promise<TobiiProDisplayArea>;
    setDisplayArea(area: TobiiProDisplayAreaInput): Promise<void>;
    setDeviceName(name: string): Promise<void>;
    /** Exact original calibration bytes or native null when none exists. Max1MiB;no filenames/filesystem access. */
    retrieveCalibrationData(): Promise<Uint8Array | null>;
    applyCalibrationData(data: Uint8Array): Promise<void>;
    /** Explicit1..16 binary keys,total<=1MiB. Returned failures preserve SDK keys/reasons;no keys are cached in metadata or written to disk. */
    applyLicenses(keys: readonly Uint8Array[]): Promise<readonly TobiiProFailedLicense[]>;
    clearAppliedLicenses(): Promise<void>;
    readonly calibration: TobiiProCalibration;
}
export interface TobiiProDiscovery {
    /** Original SDK enumeration order and duplicates. Nothing is automatically selected,claimed or subscribed. */
    readonly devices: readonly TobiiProIdentity[];
    readonly packageVersion: "2.1.0";
    readonly sdkVersion: string;
    readonly pythonVersion: readonly number[];
    /** Returned only after the discovery helper acknowledges release and exits. Not tracker authentication. */
    readonly complete: true;
    readonly close: {
        readonly forced: false;
        readonly processExited: true;
        readonly subscriptionsStopped: true;
        readonly calibrationLeft: true;
    };
}
/** Exact result hints for custom bridge implementors using the bounded public validator. */
export type TobiiProControlResults = Omit<{
    [K in keyof TobiiProControls]: TobiiProControls[K] extends (...args: never[]) => infer R ? Awaited<R> : never;
}, "calibration"> & {
    readonly calibrationEnter: void;
    readonly calibrationCollect: TobiiProCalibrationStatus;
    readonly calibrationDiscard: void;
    readonly calibrationCompute: TobiiProCalibrationResult;
    readonly calibrationLeave: void;
};
