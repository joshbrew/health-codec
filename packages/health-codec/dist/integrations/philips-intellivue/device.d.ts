import { type PullRoute } from "../../api/pull.js";
import { type HealthMetric } from "../../api/types.js";
import { type IntellivueAttribute, type IntellivueNumeric, type IntellivueWave } from "./types.js";
import { type IntellivueSession, type IntellivueSessionMetadata, type IntellivueReading } from "./session.js";
interface LocationFilter {
    readonly contextIds?: readonly number[];
    readonly handles?: readonly number[];
}
export type IntellivueSelector = LocationFilter & ({
    readonly kind: "numeric";
    readonly physioIds: readonly number[];
    readonly attributeIds?: readonly number[];
    readonly unitCodes?: readonly number[];
} | {
    readonly kind: "wave";
    readonly physioIds: readonly number[];
    readonly attributeIds?: readonly number[];
} | {
    readonly kind: "attributes";
    readonly attributeIds: readonly number[];
});
/** Getters are explicitly configured by the host;mapping a name does not establish a monitor capability or clinical meaning. */
export type IntellivueMapping = {
    readonly profile?: true;
    readonly activity?: true;
} & Partial<Readonly<Record<Exclude<HealthMetric, "profile" | "activity">, IntellivueSelector>>>;
export interface IntellivueSelection<T> {
    /** Original context/object/attribute coordinates;no flattening across sensors. Value and attribute reference the raw frame. */
    readonly records: readonly Readonly<{
        contextId: number;
        handle: number;
        attribute: IntellivueAttribute;
        value: T;
    }>[];
}
export type IntellivueMappedData<V> = V extends {
    kind: "numeric";
} ? IntellivueSelection<IntellivueNumeric> : V extends {
    kind: "wave";
} ? IntellivueSelection<IntellivueWave> : IntellivueSelection<IntellivueAttribute>;
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type IntellivueRoutes<M, C> = {
    readonly [K in Keys<M>]: PullRoute<C, IntellivueReading | IntellivueSessionMetadata> & {
        read(c: C): Promise<K extends "profile" ? IntellivueSessionMetadata : IntellivueReading>;
        select(r: K extends "profile" ? IntellivueSessionMetadata : IntellivueReading): K extends "profile" ? IntellivueSessionMetadata : K extends "activity" ? IntellivueReading : IntellivueMappedData<M[K]> | undefined;
    };
};
export interface IntellivueDeviceOptions<Input, C extends IntellivueSession> {
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
    readonly transport?: "intellivue-authorized-packets" | "intellivue-udp";
    /** Maximum unrelated packets per requested getter,default64,max4096. No hot indefinite discard loop. */ readonly maxSkippedReadings?: number;
}
/** Familiar selected getters over one source-owned APDU cursor;concrete C native tools stay on .api.connection().
 * No implicit poll,association,unit conversion,quality filter,metadata cache or linked assembly. */
export declare function intellivueDevice<const M extends IntellivueMapping, Input = Record<string, never>, C extends IntellivueSession = IntellivueSession>(mapping: M, input: IntellivueDeviceOptions<Input, C>): import("../../api/pull.js").PullDeviceDefinition<Input, C, IntellivueReading | IntellivueSessionMetadata, IntellivueRoutes<M, C>>;
export {};
