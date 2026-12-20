import type { HealthEventBatch } from "../../api/types.js";
import type { PhilipsPrs1Selector } from "./types.js";
import type { PhilipsEventProfile, PhilipsEventDeviceOptions, PhilipsEventRecord, PhilipsEventBatch, PhilipsEventReading, PhilipsEventConnection } from "./event-types.js";
export { philipsEventProfiles } from "./event-profiles.js";
/** Demand-only native .002 records. F3V0/V3 interval profiles pin headerType1/16byte geometry and retain aggregates without synthetic point events.
 * Timestamped profiles have exact codes/widths/duration semantics;unknown mapped records fence time,fixed unknown codes stop.
 * F5/F3V6 timed breaths preserve integer100ms durations/end-relative onsets. ASV statistics retain encoded gain/units with nominal interval evidence,not acquired waveform getters.
 * Native flags are vendor labels,not diagnoses. Point-event lag bytes are not apnea durations;uncertain variable breathing/clock shifts are not projected.
 */
export declare function connectPhilipsEvents<Input, const P extends PhilipsEventProfile, const S extends PhilipsPrs1Selector = {}>(profile: P, input: Input, inputOptions: PhilipsEventDeviceOptions<Input, S>, signal: AbortSignal): PhilipsEventConnection<P, S>;
/** Existing canonical HealthEventBatch shape. Only records with resolved vendor-relative onsets become events;durations/details/native bytes stay raw. */
export declare function philipsEvents<P extends PhilipsEventProfile, S extends PhilipsPrs1Selector>(reading: PhilipsEventReading<P, S>): HealthEventBatch<PhilipsEventRecord<P>>;
/** Familiar getEvents/profile with one shared cursor and one canonical .api. A later getter advances,not replays;use raw to access all native fields together. */
export declare function philipsEventsDevice<Input = undefined, const P extends PhilipsEventProfile = PhilipsEventProfile, const S extends PhilipsPrs1Selector = {}>(profile: P, inputOptions: PhilipsEventDeviceOptions<Input, S>): import("../../api/pull.js").PullDeviceDefinition<Input, PhilipsEventConnection<P, S>, PhilipsEventReading<P, S>, {
    profile: {
        read: (c: PhilipsEventConnection<P, S>) => Promise<PhilipsEventReading<P, S>>;
        select: (r: PhilipsEventReading<P, S>) => PhilipsEventBatch<P> | null;
    };
    events: {
        read: (c: PhilipsEventConnection<P, S>) => Promise<PhilipsEventReading<P, S>>;
        select: (r: PhilipsEventReading<P, S>) => HealthEventBatch<PhilipsEventRecord<P>>;
    };
}>;
