import { type PullRoute } from "../../../api/pull.js";
import type { HealthEvent } from "../../../api/types.js";
import { type NeuroelectricsLslConfig, type NeuroelectricsLslConnection, type NeuroelectricsLslOptions, type NeuroelectricsLslReading, type NeuroelectricsLslSignal, type NeuroelectricsLslMotion } from "./types.js";
type Route<C, K extends NeuroelectricsLslConfig["kind"], D> = PullRoute<C, NeuroelectricsLslReading<K>> & {
    select(r: NeuroelectricsLslReading<K>): D;
};
export type NeuroelectricsLslRoutes<Config extends NeuroelectricsLslConfig, C> = Config extends {
    readonly kind: "eeg";
} ? {
    readonly eeg: Route<C, "eeg", NeuroelectricsLslSignal<"eeg">>;
} : Config extends {
    readonly kind: "accelerometer";
} ? {
    readonly accelerometer: Route<C, "accelerometer", NeuroelectricsLslMotion>;
} : Config extends {
    readonly kind: "events";
} ? {
    readonly events: Route<C, "events", readonly HealthEvent[]>;
} : {
    readonly profile: Route<C, "quality", NeuroelectricsLslSignal<"quality">>;
};
/** Canonical markers use original LSL sample timestamps, including zero and held values. No filtering, edge detection or code translation. */
export declare function neuroelectricsLslEvents(r: NeuroelectricsLslReading<"events">): readonly HealthEvent[];
/** One explicitly selected NIC outlet. Multiple outlet definitions can share wearer attribution, but retain independent clocks/cursors; no joining/resampling. Native inlet methods stay on .api.connection(). */
export declare function neuroelectricsLslSourceDevice<const Config extends NeuroelectricsLslConfig, Input, C extends NeuroelectricsLslConnection>(input: Config, options: NeuroelectricsLslOptions<Input, C>): import("../../../api/pull.js").PullDeviceDefinition<Input, C, NeuroelectricsLslReading<import("./types.js").NeuroelectricsLslKind>, NeuroelectricsLslRoutes<Config, C>>;
export {};
