import { type PullRoute } from "../../api/pull.js";
import { type WebGazerOptions, type WebGazerSession, type WebGazerReading, type WebGazerProfile } from "./types.js";
type Reading = WebGazerReading | {
    readonly profile: WebGazerProfile;
};
type Routes = {
    readonly gaze: PullRoute<WebGazerSession, Reading> & {
        select(r: Reading): WebGazerReading | undefined;
    };
    readonly profile: PullRoute<WebGazerSession, Reading> & {
        select(r: Reading): WebGazerProfile | undefined;
    };
};
/** Register a lazy camera gaze source. Start opens the runtime/camera;getGaze runs one estimate,getProfile consumes no camera frame. Native calibration is at .api.connection(). */
export declare function webGazerDevice(input: Omit<WebGazerOptions, "signal">): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, WebGazerSession, Reading, Routes>;
export {};
