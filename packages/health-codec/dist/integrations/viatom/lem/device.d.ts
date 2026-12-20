import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomLemConnection, ViatomLemDeviceOptions, ViatomLemReading, ViatomLemInfo, ViatomLemMetadata } from "./types.js";
export interface ViatomLemMapping {
    /** Unsolicited full native status/battery/setting/opaque reports; no query or setting write. */ readonly events?: true;
    /** One explicit readonly status query per getter; includes complete current settings and native frame. */ readonly profile?: true;
}
export interface ViatomLemProfile extends ViatomLemMetadata {
    readonly info: ViatomLemInfo;
}
type Data<K> = K extends "events" ? HealthEventBatch<ViatomLemReading> : ViatomLemProfile;
type Routes<M> = {
    readonly [K in keyof M]: PullRoute<ViatomLemConnection, ViatomLemReading> & {
        select(r: ViatomLemReading, c: ViatomLemConnection): Data<K> | undefined;
    };
};
/** Compact readonly setup; getProfile queries device status, events consumes one unsolicited FIFO. Native queries live on .api.connection(). */
export declare function viatomLemDevice<const M extends ViatomLemMapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomLemMapping>, never>, input: ViatomLemDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomLemConnection, ViatomLemReading<import("./types.js").ViatomLemData>, Routes<M>>;
export {};
