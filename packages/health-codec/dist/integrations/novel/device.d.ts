import { type PullRoute } from "../../api/pull.js";
import { type NovelProfile, type NovelMapping, type NovelOptions, type NovelInput, type NovelReading, type NovelHeader, type NovelConnection, type NovelSignal, type NovelBatch } from "./types.js";
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type NovelData<P extends NovelProfile, K> = K extends "profile" ? NovelHeader<P> : K extends "activity" ? NovelBatch<P> : NovelSignal;
export type NovelRoutes<P extends NovelProfile, M> = {
    readonly [K in Keys<M>]: PullRoute<NovelConnection<P>, NovelReading<P>> & {
        select(r: NovelReading<P>): NovelData<P, K>;
    };
};
export type NovelDeviceOptions<P extends NovelProfile> = Omit<NovelOptions<P>, "signal"> & {
    readonly open: (signal: AbortSignal) => NovelInput | Promise<NovelInput>;
};
/** Few-line typed pressure/force/motion setup,one bounded demand cursor and complete original native export on .api. */
export declare function novelAsciiDevice<const P extends NovelProfile, const M extends NovelMapping<P>>(profile: P, mapping: M, input: NovelDeviceOptions<P>): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, NovelConnection<P>, NovelReading<P>, NovelRoutes<P, M>>;
export {};
