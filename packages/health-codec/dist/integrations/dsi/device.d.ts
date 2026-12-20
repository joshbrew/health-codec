import { type PullRoute, type PullDeviceDefinition } from "../../api/pull.js";
import type { HealthEvent } from "../../api/types.js";
import { type DsiConfig, type DsiDeviceOptions, type DsiLslConnection, type DsiReading, type DsiEeg } from "./types.js";
type EegRoute<C> = PullRoute<C, DsiReading> & {
    select: (reading: DsiReading) => DsiEeg;
};
type EventRoute<C> = PullRoute<C, DsiReading> & {
    select: (reading: DsiReading) => readonly HealthEvent[] | undefined;
};
export type DsiRoutes<Config extends DsiConfig, C> = {
    readonly eeg: EegRoute<C>;
} & (Config extends {
    readonly triggers: readonly unknown[];
} ? {
    readonly events: EventRoute<C>;
} : {});
/** The source clocks are publisher push times: dsi2lsl does not forward its callback's device-offset time.
 * Exactly one canonical event per nonzero selected trigger sample; repeated held levels are not hidden. */
export declare function dsiTriggerEvents(reading: DsiReading, input: DsiConfig, options?: {
    readonly maxEvents?: number;
}): readonly HealthEvent[];
/** One explicitly selected vendor-linked dsi2lsl inlet, with raw clocks/rows retained.
 * No native SDK/device discovery, montage rewriting, source-level stop, reconnection or optical conversion.
 * The host connection's exact native methods remain on .api.connection(). */
export declare function dsiLslDevice<const Config extends DsiConfig, Input, C extends DsiLslConnection>(input: Config, options: DsiDeviceOptions<Input, C>): PullDeviceDefinition<Input, C, DsiReading, DsiRoutes<Config, C>>;
export {};
