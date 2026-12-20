import { type PullRoute } from "../../../api/pull.js";
import { type SmartingLslConfig, type SmartingLslOptions, type SmartingLslConnection, type SmartingLslReading, type SmartingLslProfile, type SmartingLslEeg, type SmartingLslMotion } from "./types.js";
type Route<C, R, D> = PullRoute<C, R> & {
    select(r: R): D;
};
export type SmartingLslRoutes<S extends SmartingLslConfig, C> = {
    readonly profile: Route<C, SmartingLslReading<S["format"]>, SmartingLslProfile<S["format"]>>;
} & (S extends {
    readonly eeg: object;
} ? {
    readonly eeg: Route<C, SmartingLslReading<S["format"]>, SmartingLslEeg<S["format"]>>;
} : {}) & (S extends {
    readonly gyroscope: object;
} ? {
    readonly gyroscope: Route<C, SmartingLslReading<S["format"]>, SmartingLslMotion<S["format"]>>;
} : {}) & (S extends {
    readonly accelerometer: object;
} ? {
    readonly accelerometer: Route<C, SmartingLslReading<S["format"]>, SmartingLslMotion<S["format"]>>;
} : {}) & (S extends {
    readonly magnetometer: object;
} ? {
    readonly magnetometer: Route<C, SmartingLslReading<S["format"]>, SmartingLslMotion<S["format"]>>;
} : {});
/** Mixed observed outlet with one shared cursor. Projections share owned native snapshots;unmapped rows remain in raw/getProfile. No vendor stream layout,calibration,ASR state or100Hz motion reconstruction is guessed. */
export declare function smartingLslSourceDevice<const S extends SmartingLslConfig, Input, C extends SmartingLslConnection>(input: S, options: SmartingLslOptions<Input, C>): import("../../../api/pull.js").PullDeviceDefinition<Input, C, SmartingLslReading<import("./types.js").SmartingLslFormat>, SmartingLslRoutes<S, C>>;
export {};
