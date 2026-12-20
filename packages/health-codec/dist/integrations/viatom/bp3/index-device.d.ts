import { type PullRoute } from "../../../api/pull.js";
import { type ViatomBp3Input, type ViatomBp3Acquisition } from "./acquisition.js";
import type { ViatomBp3IndexOptions, ViatomBp3Index, ViatomBp3IndexRecord, ViatomBp3BloodPressure } from "./types.js";
type Kind = "blood-pressure" | "ecg";
type Input<K extends Kind> = ViatomBp3IndexOptions<K> & Omit<ViatomBp3Input, "native" | "bytes"> & ({
    readonly bytes: Uint8Array;
    readonly native?: never;
} | {
    readonly bytes?: never;
    readonly native: Omit<NonNullable<ViatomBp3Input["native"]>, "fileName">;
}) & {
    readonly expectedUid: number;
    readonly batchRecords?: number;
};
export type ViatomBp3IndexDeviceOptions<K extends Kind> = Input<K>;
type Mapping<K> = {
    readonly heartRate?: true;
    readonly profile?: true;
} & (K extends "blood-pressure" ? {
    readonly bloodPressure?: true;
} : {});
type Keys<M> = {
    [P in keyof M]-?: undefined extends M[P] ? never : P;
}[keyof M];
export interface ViatomBp3IndexProfile<K extends Kind> {
    readonly profile: "bp3-sdk139-stored";
    readonly kind: K;
    readonly version: number;
    readonly fileType: number;
    readonly header: Uint8Array;
    readonly expectedUid: number;
    readonly selectedRecords: number;
    readonly integrity: "unverified";
    readonly clockBasis: "native-seconds-unresolved";
}
export interface ViatomBp3IndexConnection<K extends Kind> {
    readonly closed: boolean;
    profile(): ViatomBp3IndexProfile<K>;
    readBlock(records?: number): {
        readonly start: number;
        readonly count: number;
        readonly done: boolean;
        readonly records: readonly ViatomBp3IndexRecord<K>[];
    };
    /** Full native multi-user index,local administrative access. Do not forward without device-user authorization. */ index(): ViatomBp3Index<K>;
    acquisition(): ViatomBp3Acquisition | null;
    close(): void;
}
type Reading<K extends Kind> = {
    readonly source: ViatomBp3Input["source"];
    readonly metadata: ViatomBp3IndexProfile<K>;
    readonly kind: "profile";
    readonly done: true;
} | {
    readonly source: ViatomBp3Input["source"];
    readonly metadata: ViatomBp3IndexProfile<K>;
    readonly kind: "records";
    readonly block: ReturnType<ViatomBp3IndexConnection<K>["readBlock"]>;
    readonly done: boolean;
};
export interface ViatomBp3IndexHeartRate {
    readonly values: Uint16Array;
    readonly unit: "bpm";
    readonly origin: "recording-summary";
    readonly validity: "not-specified";
    readonly clockBasis: "record-index";
}
type Data<P, K extends Kind> = P extends "profile" ? ViatomBp3IndexProfile<K> : P extends "bloodPressure" ? {
    readonly records: readonly ViatomBp3BloodPressure[];
} : ViatomBp3IndexHeartRate;
type Routes<M, K extends Kind> = {
    readonly [P in Keys<M>]: PullRoute<ViatomBp3IndexConnection<K>, Reading<K>> & {
        select(r: Reading<K>): Data<P, K> | undefined;
    };
};
/** Finite common BP/HR getters select ONE explicitly chosen device UID. Native indexes retain all users on .api.
 * getBloodPressure/getHeartRate consume one shared record cursor;use .raw for all fields of each returned record.
 */
export declare function viatomBp3IndexDevice<const K extends Kind, const M extends Mapping<K>>(mapping: M & Record<Exclude<keyof M, keyof Mapping<K>>, never>, input: Input<K>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomBp3IndexConnection<K>, Reading<K>, Routes<M, K>>;
export {};
