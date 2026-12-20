import type { MendiSensor, MendiImu, MendiCalibration } from "./types.js";
export interface MendiCommandMessages {
    readonly sensor: MendiSensor;
    readonly imu: MendiImu;
    readonly calibration: MendiCalibration;
}
/** Typed V4 control encoding only;no radio access. All fields are explicitly encoded,including zero/false.
 * Register address/data/length and calibration bounds follow the selected schema's command conventions.
 * This does not acknowledge register state or make arbitrary firmware register values safe.
 */
export declare function encodeMendiCommand<K extends keyof MendiCommandMessages>(kind: K, input: MendiCommandMessages[K]): Uint8Array;
