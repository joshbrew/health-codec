import { type PullDeviceDefinition, type PullRoute } from "../../api/pull.js";
import { type BrainAccessConfig, type BrainAccessMode, type BrainAccessLslConnection, type BrainAccessDeviceOptions, type BrainAccessReading, type BrainAccessEeg, type BrainAccessMotion } from "./types.js";
type Route<C, R, Data> = PullRoute<C, R> & {
    select(reading: R): Data;
};
export type BrainAccessRoutes<Config extends BrainAccessConfig, C> = {
    readonly eeg: Route<C, BrainAccessReading<BrainAccessMode<Config>>, BrainAccessEeg<BrainAccessMode<Config>>>;
} & (Config extends {
    readonly accelerometer: true;
} ? {
    readonly accelerometer: Route<C, BrainAccessReading<BrainAccessMode<Config>>, BrainAccessMotion<"accelerometer">>;
} : {}) & (Config extends {
    readonly gyroscope: true;
} ? {
    readonly gyroscope: Route<C, BrainAccessReading<BrainAccessMode<Config>>, BrainAccessMotion<"gyroscope">>;
} : {});
/** One common exclusive source cursor. Native LSL rows/clocks survive in raw; each EEG row includes its paired contact state.
 * Normal mode is the default pin; a test-signal outlet requires explicit selection and remains tagged in data/raw.
 * No interpolation, contact gating, fabricated missing-sample flags or physical model/impedance inference. */
export declare function brainAccessLslDevice<const Config extends BrainAccessConfig, Input, C extends BrainAccessLslConnection>(input: Config, options: BrainAccessDeviceOptions<Input, C>): PullDeviceDefinition<Input, C, BrainAccessReading<BrainAccessMode<Config>>, BrainAccessRoutes<Config, C>>;
export {};
