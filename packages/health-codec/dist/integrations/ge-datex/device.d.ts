import { type PullRoute } from "../../api/pull.js";
import { type HealthMetric } from "../../api/types.js";
import { type DatexWaveform, type DatexWaveformName, type DatexOpaqueSubrecord, type DatexSubrecord } from "./types.js";
import type { DatexGroup, DatexPhysiology, DatexPhysiologyClass, DatexPhysiologyDataMap } from "./physiology-types.js";
import { type DatexSession, type DatexReading, type DatexFeedMetadata } from "./session.js";
type GroupNames<C extends DatexPhysiologyClass> = {
    [G in keyof DatexPhysiologyDataMap[C]]: DatexPhysiologyDataMap[C][G] extends DatexGroup<object> ? G : never;
}[keyof DatexPhysiologyDataMap[C]] & string;
type Values<C extends DatexPhysiologyClass, G extends GroupNames<C>> = DatexPhysiologyDataMap[C][G] extends DatexGroup<infer V> ? V : never;
type NumberKeys<T> = {
    [K in keyof T]: T[K] extends number ? K : never;
}[keyof T] & string;
export type DatexNumericSelector = {
    [C in DatexPhysiologyClass]: {
        [G in GroupNames<C>]: {
            readonly kind: "numeric";
            readonly class: C;
            readonly group: G;
            readonly fields: readonly NumberKeys<Values<C, G>>[];
        };
    }[GroupNames<C>];
}[DatexPhysiologyClass];
interface LocationFilter {
    readonly plugIds?: readonly number[];
    readonly driLevels?: readonly number[];
}
export type DatexSelector = LocationFilter & (DatexNumericSelector | {
    readonly kind: "waveform";
    readonly names: readonly DatexWaveformName[];
} | {
    readonly kind: "physiology";
    readonly classes: readonly (DatexPhysiologyClass | "unknown")[];
} | {
    readonly kind: "opaque";
    readonly mainTypes: readonly number[];
    readonly subtypes?: readonly number[];
});
export type DatexMapping = {
    readonly profile?: true;
    readonly activity?: true;
} & Partial<Readonly<Record<Exclude<HealthMetric, "profile" | "activity">, DatexSelector>>>;
/** Selected values reference the original native subrecord. No units,clock conversion or status filtering is invented. */
export interface DatexSelection<V> {
    readonly records: readonly {
        readonly subrecord: DatexSubrecord;
        readonly value: V;
    }[];
}
export type DatexMappedData<S> = S extends {
    kind: "waveform";
} ? DatexSelection<DatexWaveform> : S extends {
    kind: "physiology";
    classes: readonly (infer C)[];
} ? DatexSelection<Extract<DatexPhysiology, {
    class: C;
}>> : S extends {
    kind: "numeric";
    class: infer C extends DatexPhysiologyClass;
    group: infer G;
    fields: readonly (infer F)[];
} ? G extends GroupNames<C> ? DatexSelection<{
    readonly group: DatexPhysiologyDataMap[C][G];
    readonly values: Pick<Values<C, G>, Extract<F, keyof Values<C, G>>>;
}> : never : DatexSelection<DatexOpaqueSubrecord>;
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type DatexRoutes<M, C> = {
    readonly [K in Keys<M>]: PullRoute<C, DatexReading | DatexFeedMetadata> & {
        read(c: C): Promise<K extends "profile" ? DatexFeedMetadata : DatexReading>;
        select(r: K extends "profile" ? DatexFeedMetadata : DatexReading): K extends "profile" ? DatexFeedMetadata : K extends "activity" ? DatexReading : DatexMappedData<M[K]> | undefined;
    };
};
export interface DatexDeviceOptions<Input, C extends DatexSession> {
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
    /** Maximum unrelated records consumed for one getter,default64,max4096. */ readonly maxSkippedReadings?: number;
}
/** Selected familiar getters over one source-owned cursor. Native session tools remain on .api.connection(). */
export declare function datexDevice<const M extends DatexMapping, Input = Record<string, never>, C extends DatexSession = DatexSession>(mapping: M, input: DatexDeviceOptions<Input, C>): import("../../api/pull.js").PullDeviceDefinition<Input, C, DatexReading | DatexFeedMetadata, DatexRoutes<M, C>>;
export {};
