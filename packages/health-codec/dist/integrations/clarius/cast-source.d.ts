import { castRoutes } from "./cast-device.js";
import type { ClariusCastHost, ClariusCastEvent } from "./cast-types.js";
export interface ClariusCastSource extends ClariusCastHost {
    /** One demand removes one owned event from the host's bounded native queue. Null is an empty pull, not EOF. */
    read(): Promise<ClariusCastEvent | null>;
}
export type ClariusCastPullRoutes<C extends ClariusCastSource> = {
    readonly [K in keyof ReturnType<typeof castRoutes>]: {
        readonly read: (connection: C) => Promise<ClariusCastEvent | null>;
        readonly select: ReturnType<typeof castRoutes>[K]["select"];
    };
};
/** Demand-driven native-host route using the same getters/projections as Cast callbacks.
 * Adds no callback ring, background drain, timer acquisition or decoded history. The host owns native queue bounds.
 * Concrete source read/status/cleanup tools remain on .api.connection(). */
export declare function clariusCastSourceDevice<Input, C extends ClariusCastSource>(options: {
    readonly connect: (input: Input, signal: AbortSignal) => Promise<C>;
}): import("../../api/pull.js").PullDeviceDefinition<Input, C, ClariusCastEvent, ClariusCastPullRoutes<C>>;
