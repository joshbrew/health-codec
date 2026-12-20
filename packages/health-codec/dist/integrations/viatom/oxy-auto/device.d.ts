import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomAutomaticOptions, ViatomAutomaticConnection, ViatomAutomaticMetadata, ViatomAutomaticReading, ViatomAutomaticPolicy } from "./types.js";
import type { ViatomS3Parameters, ViatomS3Wave, ViatomS3Ppg, ViatomS3Accelerometer, ViatomS3Sleep } from "../oxy-s3/types.js";
export interface ViatomAutomaticMapping {
    readonly oxygenSaturation?: true;
    readonly heartRate?: true;
    readonly ppg?: true | "raw-optical";
    readonly accelerometer?: true;
    readonly sleep?: true;
    readonly activity?: true;
    readonly events?: true;
    readonly profile?: true;
}
export interface ViatomAutomaticSignal<K> {
    readonly values: K extends "oxygenSaturation" ? Uint8Array : Uint16Array;
    readonly unit: K extends "oxygenSaturation" ? "%" : "bpm";
    readonly parameters: ViatomS3Parameters;
    readonly validity: "native-flags";
    readonly clockBasis: "host-receipt";
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading<P extends string, N extends string, I extends number, F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2", T = ViatomAutomaticMetadata<P, N, I, F>> = ViatomAutomaticReading<F> | {
    readonly kind: "profile";
    readonly profile: T;
};
type Data<K, V, P extends string, N extends string, I extends number, F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2", T = ViatomAutomaticMetadata<P, N, I, F>> = K extends "oxygenSaturation" | "heartRate" ? ViatomAutomaticSignal<K> : K extends "ppg" ? V extends "raw-optical" ? ViatomS3Ppg : ViatomS3Wave : K extends "accelerometer" ? ViatomS3Accelerometer : K extends "sleep" ? ViatomS3Sleep : K extends "activity" ? ViatomS3Parameters : K extends "events" ? HealthEventBatch<ViatomAutomaticReading<F>> : T;
type Routes<M, P extends string, N extends string, I extends number, F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2", C extends ViatomAutomaticConnection<P, N, I, F>> = {
    readonly [K in Keys<M>]: PullRoute<C, Reading<P, N, I, F, ReturnType<C["metadata"]>>> & {
        select(r: Reading<P, N, I, F, ReturnType<C["metadata"]>>): Data<K, M[K], P, N, I, F, ReturnType<C["metadata"]>> | undefined;
    };
};
/** Familiar selected getters over one bounded native FIFO. Feed settings are explicit,not inferred from mapping.
 * Read one native/event packet for correlated channels;skipped unrelated packets are counted by the common cursor.
 */
export declare function viatomAutomaticDevice<const M extends ViatomAutomaticMapping, P extends string, N extends string, I extends number, F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2", C extends ViatomAutomaticConnection<P, N, I, F> = ViatomAutomaticConnection<P, N, I, F>>(mapping: M & Record<Exclude<keyof M, keyof ViatomAutomaticMapping>, never>, input: Omit<ViatomAutomaticOptions<P, N>, "signal">, policy: ViatomAutomaticPolicy<P, N, I, F>, open?: (input: ViatomAutomaticOptions<P, N>, signal: AbortSignal) => C): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, C, Reading<P, N, I, F, ReturnType<C["metadata"]>>, Routes<M, P, N, I, F, C>>;
export {};
