import type { SourceIdentity } from "../../../core/index.js";
import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomCheckmeStreamParameters } from "./stream-types.js";
export interface CheckmeStreamMapping {
    readonly ecg?: true;
    readonly ppg?: true;
    readonly heartRate?: true;
    readonly oxygenSaturation?: true;
    readonly events?: true;
    readonly profile?: true;
}
interface NativeReading {
    readonly kind: string;
    readonly source: SourceIdentity;
    readonly receivedTimeMs: number;
    readonly data: {
        readonly ecg: unknown;
        readonly ppg: unknown;
        readonly parameters: ViatomCheckmeStreamParameters;
    };
}
interface Connection {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    read(): Promise<NativeReading | null>;
    metadata(): unknown;
    close(): unknown;
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Native<C extends Connection> = NonNullable<Awaited<ReturnType<C["read"]>>>;
type Reading<C extends Connection, PK extends string> = Native<C> | {
    readonly kind: PK;
    readonly metadata: ReturnType<C["metadata"]>;
};
type Data<C extends Connection, K> = K extends "ecg" ? Native<C>["data"]["ecg"] : K extends "ppg" ? Native<C>["data"]["ppg"] : K extends "profile" ? ReturnType<C["metadata"]> : K extends "events" ? HealthEventBatch<Native<C>> : {
    readonly values: K extends "heartRate" ? Uint16Array : Uint8Array;
    readonly unit: K extends "heartRate" ? "bpm" : "%";
    readonly validity: "not-specified";
    readonly clockBasis: "host-receipt";
};
type Routes<M, C extends Connection, PK extends string> = {
    readonly [K in Keys<M>]: PullRoute<C, Reading<C, PK>> & {
        select(r: Reading<C, PK>): Data<C, K> | undefined;
    };
};
/** Internal common projection for identical native43-byte fields. Family wrappers own explicit transport/rate/calibration/control policy. */
export declare function checkmeStreamDevice<const M extends CheckmeStreamMapping, C extends Connection, const PK extends string>(mapping: M & Record<Exclude<keyof M, keyof CheckmeStreamMapping>, never>, o: {
    readonly id: string;
    readonly eventSystem: string;
    readonly clockPrefix: string;
    readonly profileKind: PK;
    readonly source: SourceIdentity;
    readonly connect: (signal: AbortSignal) => C | Promise<C>;
}): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, C, Reading<C, PK>, Routes<M, C, PK>>;
export {};
