import { type PullRoute } from "../../../api/pull.js";
import type { ViatomBpm188Options, ViatomBpm188HistoryOptions, ViatomBpm188History, ViatomBpm188HistoryReading, ViatomBpm188Metadata, ViatomBpm188Record, ViatomBpm188Close } from "./types.js";
export type ViatomBpm188HistoryDeviceOptions = Omit<ViatomBpm188Options, "signal"> & {
    readonly deviceUserId: 0 | 1;
    readonly history?: Omit<ViatomBpm188HistoryOptions, "signal">;
    readonly batchRecords?: number;
};
export interface ViatomBpm188HistoryProfile {
    readonly native: ViatomBpm188Metadata;
    readonly selectedDeviceUserId: 0 | 1;
    readonly selectedRecords: number;
    readonly complete: true;
    readonly completion: "both-native-bank-terminals";
    readonly integrity: "frame-xor-only";
}
export interface ViatomBpm188HistoryAcquisition {
    readonly requestRaw: Uint8Array;
    readonly receivedBytes: number;
    readonly bankTerminals: readonly [0, 1];
    readonly close: ViatomBpm188Close;
}
export interface ViatomBpm188HistoryConnection {
    readonly closed: boolean;
    profile(): ViatomBpm188HistoryProfile;
    readBlock(records?: number): {
        readonly start: number;
        readonly count: number;
        readonly done: boolean;
        readonly records: readonly ViatomBpm188HistoryReading[];
    };
    /** Full native two-user download,local administrative access. Common results/raw blocks are selected-user-only. */ history(): ViatomBpm188History;
    acquisition(): ViatomBpm188HistoryAcquisition;
    close(): void;
}
export interface ViatomBpm188HistoryHeartRate {
    readonly values: Uint16Array;
    readonly unit: "bpm";
    readonly origin: "history-record";
    readonly validity: "not-specified";
    readonly clockBasis: "record-index";
    readonly calendars: readonly ViatomBpm188Record["calendar"][];
}
type Mapping = {
    readonly bloodPressure?: true;
    readonly heartRate?: true;
    readonly profile?: true;
};
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading = {
    readonly source: ViatomBpm188Options["source"];
    readonly metadata: ViatomBpm188HistoryProfile;
} & ({
    readonly kind: "profile";
    readonly done: true;
} | {
    readonly kind: "records";
    readonly block: ReturnType<ViatomBpm188HistoryConnection["readBlock"]>;
    readonly done: boolean;
});
type Data<K> = K extends "profile" ? ViatomBpm188HistoryProfile : K extends "bloodPressure" ? {
    readonly records: readonly ViatomBpm188Record[];
} : ViatomBpm188HistoryHeartRate;
type Routes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomBpm188HistoryConnection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Compact finite native history workflow:INFO,bounded two-bank transfer,clean link close,then selected-user BP/pulse getters.
 * Bank terminal record packets remain records;no undocumented empty-record heuristic or user mapping is invented.
 */
export declare function viatomBpm188HistoryDevice<const M extends Mapping>(mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>, input: ViatomBpm188HistoryDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomBpm188HistoryConnection, Reading, Routes<M>>;
export {};
