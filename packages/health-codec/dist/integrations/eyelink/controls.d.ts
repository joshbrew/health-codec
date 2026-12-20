import { type EyeLinkTime, type EyeLinkProfile } from "./types.js";
export type EyeLinkGrant = "configuration" | "messages" | "calibration" | "files";
export declare const eyeLinkSampleFields: readonly ["LEFT", "RIGHT", "GAZE", "HREF", "PUPIL", "AREA", "GAZERES", "STATUS", "INPUT", "BUTTON", "HTARGET"];
export declare const eyeLinkEventFields: readonly ["LEFT", "RIGHT", "FIXATION", "FIXUPDATE", "SACCADE", "BLINK", "MESSAGE", "BUTTON", "INPUT"];
export declare const eyeLinkEventDataFields: readonly ["GAZE", "GAZERES", "HREF", "AREA", "VELOCITY", "STATUS"];
export interface EyeLinkConfiguration {
    /** Inclusive display pixel bounds [left,top,right,bottom],not width/height. */
    readonly screenPixelCoords?: readonly [number, number, number, number];
    readonly linkSampleData?: readonly (typeof eyeLinkSampleFields)[number][];
    readonly linkEventFilter?: readonly (typeof eyeLinkEventFields)[number][];
    readonly linkEventData?: readonly (typeof eyeLinkEventDataFields)[number][];
    /** Native arbitrary pupil diameter when true,area when false. Never a mm conversion. */
    readonly pupilDiameter?: boolean;
    /** Tracker/model/firmware must support the selected native calibration mode. */
    readonly calibrationType?: "H3" | "HV3" | "HV5" | "HV9" | "HV13";
}
export interface EyeLinkStatus {
    readonly recordingActive: boolean;
    readonly modeFlags: number;
    readonly trackerTime: EyeLinkTime;
    readonly trackerVersionCode: number;
    /** Native [eye,samples/sec,CR mode,file filter,link filter];null until a sample/eye event was read. No inferred mode. */
    readonly modeData: readonly [number, number, number, number, number] | null;
    readonly calibration: EyeLinkCalibrationResult;
}
export interface EyeLinkCalibrationResult {
    /** Original SDK calibration/validation/drift result (including NO_REPLY/abort/failure);not a boolean success score. */
    readonly result: number;
    readonly message: string;
}
export interface EyeLinkTransferResult {
    readonly remoteName: string;
    /** Exact host-pinned destination;the private staging file is atomically linked without replacement. */
    readonly localPath: string;
    readonly bytes: number;
    readonly nativeBytes: number;
    readonly sha256: string;
}
export interface EyeLinkControlResults {
    status: EyeLinkStatus;
    configure: {
        readonly commands: readonly {
            readonly command: string;
            readonly result: number;
        }[];
        readonly pupilUnit: EyeLinkProfile["pupilUnit"];
    };
    message: {
        readonly result: number;
    };
    startRecording: {
        readonly result: 0;
    };
    stopRecording: null;
    calibrate: EyeLinkCalibrationResult;
    driftCorrect: {
        readonly result: number;
        readonly calibration: EyeLinkCalibrationResult;
    };
    openDataFile: {
        readonly result: 0;
    };
    closeDataFile: {
        readonly result: 0;
    };
    transferDataFile: EyeLinkTransferResult;
}
export type EyeLinkControl = keyof EyeLinkControlResults;
export declare function eyeLinkControlObject(v: unknown, allowed: readonly string[], required?: readonly string[]): Record<string, unknown>;
export declare function eyeLinkGrants(value: unknown): readonly EyeLinkGrant[];
/** Finite SDK command builder;never accepts raw command strings,extra keys or executable properties. */
export declare function eyeLinkConfiguration(value: unknown): readonly string[];
/** Admits typed SDK control results without converting native status/error/clock meanings. */
export declare function snapshotEyeLinkControl<M extends EyeLinkControl>(method: M, value: unknown): EyeLinkControlResults[M];
