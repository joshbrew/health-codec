import { type PullRoute } from "../../../api/pull.js";
import { type MoticonEndpointSession, type MoticonEndpointReading, type MoticonEndpointMetadata } from "./types.js";
export interface MoticonEndpointMapping {
    readonly activity?: true;
    readonly profile?: true;
}
export interface MoticonEndpointDeviceOptions<Input, C extends MoticonEndpointSession> {
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type MoticonEndpointRoutes<C extends MoticonEndpointSession, M> = {
    readonly [K in Keys<M>]: PullRoute<C, MoticonEndpointReading | MoticonEndpointMetadata> & {
        read(c: C): Promise<K extends "profile" ? MoticonEndpointMetadata : MoticonEndpointReading>;
        select(r: K extends "profile" ? MoticonEndpointMetadata : MoticonEndpointReading): K extends "profile" ? MoticonEndpointMetadata : MoticonEndpointReading;
    };
};
/** Common profile/activity only until the matching SDK schema is supplied.
 * Native connection types are retained on .api;no sensor fields/commands guessed. */
export declare function moticonEndpointDevice<const M extends MoticonEndpointMapping, Input, C extends MoticonEndpointSession>(mapping: M, options: MoticonEndpointDeviceOptions<Input, C>): import("../../../api/pull.js").PullDeviceDefinition<Input, C, MoticonEndpointMetadata | MoticonEndpointReading, MoticonEndpointRoutes<C, M>>;
export {};
