import { type PullRoute } from "../../../api/pull.js";
import { type ViatomLpBp2wInput, type ViatomLpBp2wAcquisition } from "./acquisition.js";
import type { ViatomLpBp2wIndexOptions, ViatomLpBp2wIndex, ViatomLpBp2wIndexRecord, ViatomLpBp2wBloodPressure } from "./types.js";
type Kind = "blood-pressure" | "ecg";
type Input<K extends Kind> = ViatomLpBp2wIndexOptions<K> & Omit<ViatomLpBp2wInput, "native" | "bytes"> & ({
    readonly bytes: Uint8Array;
    readonly native?: never;
} | {
    readonly bytes?: never;
    readonly native: Omit<NonNullable<ViatomLpBp2wInput["native"]>, "fileName">;
}) & {
    readonly expectedUid: number;
    readonly batchRecords?: number;
};
export type ViatomLpBp2wIndexDeviceOptions<K extends Kind> = Input<K>;
type Mapping<K> = {
    readonly heartRate?: true;
    readonly profile?: true;
} & (K extends "blood-pressure" ? {
    readonly bloodPressure?: true;
} : {});
type Keys<M> = {
    [P in keyof M]-?: undefined extends M[P] ? never : P;
}[keyof M];
export interface ViatomLpBp2wIndexProfile<K extends Kind> {
    readonly profile: "lpbp2w-sdk139-stored";
    readonly kind: K;
    readonly version: number;
    readonly fileType: number;
    readonly header: Uint8Array;
    readonly expectedUid: number;
    readonly selectedRecords: number;
    readonly integrity: "unverified";
    readonly clockBasis: "native-seconds-unresolved";
}
export interface ViatomLpBp2wIndexConnection<K extends Kind> {
    readonly closed: boolean;
    profile(): ViatomLpBp2wIndexProfile<K>;
    readBlock(records?: number): {
        readonly start: number;
        readonly count: number;
        readonly done: boolean;
        readonly records: readonly ViatomLpBp2wIndexRecord<K>[];
    };
    /** Full native multi-user index,local administrative access. Do not forward without device-user authorization. */ index(): ViatomLpBp2wIndex<K>;
    acquisition(): ViatomLpBp2wAcquisition | null;
    close(): void;
}
type Reading<K extends Kind> = {
    readonly source: ViatomLpBp2wInput["source"];
    readonly metadata: ViatomLpBp2wIndexProfile<K>;
    readonly kind: "profile";
    readonly done: true;
} | {
    readonly source: ViatomLpBp2wInput["source"];
    readonly metadata: ViatomLpBp2wIndexProfile<K>;
    readonly kind: "records";
    readonly block: ReturnType<ViatomLpBp2wIndexConnection<K>["readBlock"]>;
    readonly done: boolean;
};
export interface ViatomLpBp2wIndexHeartRate {
    readonly values: Uint16Array;
    readonly unit: "bpm";
    readonly origin: "recording-summary";
    readonly validity: "not-specified";
    readonly clockBasis: "record-index";
}
type Data<P, K extends Kind> = P extends "profile" ? ViatomLpBp2wIndexProfile<K> : P extends "bloodPressure" ? {
    readonly records: readonly ViatomLpBp2wBloodPressure[];
} : ViatomLpBp2wIndexHeartRate;
type Routes<M, K extends Kind> = {
    readonly [P in Keys<M>]: PullRoute<ViatomLpBp2wIndexConnection<K>, Reading<K>> & {
        select(r: Reading<K>): Data<P, K> | undefined;
    };
};
/** Finite common BP/HR getters select ONE explicitly chosen device UID. Native indexes retain all users on .api.
 * getBloodPressure/getHeartRate consume one shared record cursor;use .raw for all fields of each returned record.
 */
export declare function viatomLpBp2wIndexDevice<const K extends Kind, const M extends Mapping<K>>(mapping: M & Record<Exclude<keyof M, keyof Mapping<K>>, never>, input: Input<K>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomLpBp2wIndexConnection<K>, Reading<K>, Routes<M, K>>;
export {};
