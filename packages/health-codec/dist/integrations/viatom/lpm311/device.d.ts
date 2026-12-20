import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomLpm311Connection, ViatomLpm311DeviceOptions, ViatomLpm311Reading, ViatomLpm311Data, ViatomLpm311Metadata } from "./types.js";
export interface ViatomLpm311Mapping {
    /** Complete source lipid panel with reported analytes, separate SDK calculations, raw text and local date. */ readonly lipids?: true;
    /** Same FIFO;one event per original44-byte record, full native/raw report retained. */ readonly events?: true;
    /** Static selected model/profile/limits. No native serial or data query invented. */ readonly profile?: true;
}
type Reading = ViatomLpm311Reading | {
    readonly kind: "lpm311-profile";
    readonly profile: ViatomLpm311Metadata;
};
type Data<K> = K extends "lipids" ? ViatomLpm311Data : K extends "events" ? HealthEventBatch<ViatomLpm311Reading> : ViatomLpm311Metadata;
type Routes<M> = {
    readonly [K in keyof M]: PullRoute<ViatomLpm311Connection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Familiar typed getLipids/events/profile and canonical .api.connection(),one retained source FIFO. */
export declare function viatomLpm311Device<const M extends ViatomLpm311Mapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomLpm311Mapping>, never>, input: ViatomLpm311DeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomLpm311Connection, Reading, Routes<M>>;
export {};
