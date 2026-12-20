import { type PullRoute } from "../../../api/pull.js";
import { type BrainAccessSdkSelection, type BrainAccessSdkSourceOptions, type BrainAccessSdkConnection, type BrainAccessSdkMetadata, type BrainAccessSdkReading, type BrainAccessSdkSignal, type BrainAccessSdkMotion } from "./types.js";
type Metric<S> = "profile" | Extract<keyof S, "eeg" | "emg" | "ecg" | "eog"> | (S extends {
    readonly accelerometer: true;
} ? "accelerometer" : never) | (S extends {
    readonly gyroscope: true;
} ? "gyroscope" : never);
type Raw = BrainAccessSdkReading | {
    readonly profile: Readonly<BrainAccessSdkMetadata>;
    readonly metadata: Readonly<BrainAccessSdkMetadata>;
};
type Data<K> = K extends "profile" ? Readonly<BrainAccessSdkMetadata> : K extends "accelerometer" | "gyroscope" ? BrainAccessSdkMotion : BrainAccessSdkSignal;
export type BrainAccessSdkRoutes<S, C extends BrainAccessSdkConnection> = {
    readonly [K in Metric<S>]: PullRoute<C, Raw> & {
        select(raw: Raw): Data<K> | undefined;
    };
};
/** Selected generic getters over a newly owned3.6.1 SDK callback source. No native SDK,scan,BLE,Python or filesystem access on registration.
 * One demand-driven cursor,all original rows in raw,common arrays share owned raw rows. Exact C methods survive at .api.connection(). */
export declare function brainAccessSdkSourceDevice<const S extends BrainAccessSdkSelection, C extends BrainAccessSdkConnection>(selection: S, input: BrainAccessSdkSourceOptions<C>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, C, Raw, BrainAccessSdkRoutes<S, C>>;
export {};
