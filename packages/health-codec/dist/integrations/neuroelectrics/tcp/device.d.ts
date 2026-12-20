import { type PullRoute } from "../../../api/pull.js";
import type { HealthEvent } from "../../../api/types.js";
import { type NeuroelectricsTcpLayout, type NeuroelectricsTcpBaseSession, type NeuroelectricsTcpReading, type NeuroelectricsTcpEeg } from "./types.js";
export declare function neuroelectricsTcpEvents(r: NeuroelectricsTcpReading): readonly HealthEvent[];
type Eeg<C> = PullRoute<C, NeuroelectricsTcpReading> & {
    select(r: NeuroelectricsTcpReading): NeuroelectricsTcpEeg;
};
type Events<C> = PullRoute<C, NeuroelectricsTcpReading> & {
    select(r: NeuroelectricsTcpReading): readonly HealthEvent[];
};
export type NeuroelectricsTcpRoutes<L extends NeuroelectricsTcpLayout, C> = {
    readonly eeg: Eeg<C>;
} & (L extends {
    readonly markers: true;
} ? {
    readonly events: Events<C>;
} : {});
/** One owned live cursor shared by EEG/events. Use neuroelectricsTcpEvents(result.raw) on the same common EEG reading for synchronized markers without consuming another block. */
export declare function neuroelectricsTcpSourceDevice<const L extends NeuroelectricsTcpLayout, Input, C extends NeuroelectricsTcpBaseSession>(input: L, options: {
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
    readonly emptyPollMs?: number;
    readonly maxEmptyPollMs?: number;
}): import("../../../api/pull.js").PullDeviceDefinition<Input, C, NeuroelectricsTcpReading, NeuroelectricsTcpRoutes<L, C>>;
export {};
