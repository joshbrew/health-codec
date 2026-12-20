import { type PullRoute } from "../../api/pull.js";
import { type TobiiProConnection, type TobiiProStream, type TobiiProBatch, type TobiiProMetadata, type TobiiProPupil, type TobiiProSourceOptions } from "./types.js";
type Metric<S extends readonly TobiiProStream[]> = "profile" | (Extract<S[number], "gaze"> extends never ? never : "gaze" | "pupil") | (Extract<S[number], "eyeImages"> extends never ? never : "video") | (Exclude<S[number], "gaze" | "eyeImages"> extends never ? never : "events");
type Reading = TobiiProBatch | {
    readonly profile: TobiiProMetadata;
};
type Data<M, S extends readonly TobiiProStream[]> = M extends "profile" ? TobiiProMetadata : M extends "pupil" ? TobiiProPupil : M extends "gaze" ? TobiiProBatch<"gaze"> : M extends "video" ? TobiiProBatch<"eyeImages"> : TobiiProBatch<Exclude<S[number], "gaze" | "eyeImages">>;
export type TobiiProRoutes<S extends readonly TobiiProStream[], C> = {
    readonly [K in Metric<S>]: PullRoute<C, Reading> & {
        select(r: Reading): Data<K, S> | undefined;
    };
};
/** Generic handles over one exact serial/address and explicitly selected streams. Native methods stay on .api.connection().
 * Gaze/pupil share new native samples,not a replay cache. Events drain selected auxiliary streams round-robin without clock conversion.
 */
export declare function tobiiProSourceDevice<const S extends readonly TobiiProStream[], C extends TobiiProConnection>(options: TobiiProSourceOptions<C> & {
    readonly streams: S;
}): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, C, Reading, TobiiProRoutes<S, C>>;
export {};
