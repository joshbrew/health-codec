import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { SourceIdentity } from "../../../core/index.js";
import { type ClassicCheckmeAcquisition } from "../checkme/acquire.js";
import type { ViatomCheckmeCalendar } from "../checkme/calendar.js";
import type { ViatomCheckmeLeDownloadOptions } from "../checkme-le/native-types.js";
import type { ViatomCheckmePodOptions, ViatomCheckmePodConnection, ViatomCheckmePodMetadata, ViatomCheckmePodReading, ViatomCheckmePodWave, ViatomCheckmePodInfoPins, ViatomCheckmePodLogOptions, ViatomCheckmePodLog, ViatomCheckmePodLogHeader, ViatomCheckmePodLogBlock } from "./types.js";
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Mapping = {
    readonly heartRate?: true;
    readonly oxygenSaturation?: true;
    readonly temperature?: true;
    readonly ppg?: true;
    readonly events?: true;
    readonly profile?: true;
};
type Reading = ViatomCheckmePodReading | {
    readonly kind: "checkme-pod-profile";
    readonly metadata: ViatomCheckmePodMetadata;
};
type Data<K> = K extends "ppg" ? ViatomCheckmePodWave : K extends "profile" ? ViatomCheckmePodMetadata : K extends "events" ? HealthEventBatch<ViatomCheckmePodReading> : K extends "temperature" ? {
    readonly values: Float64Array;
    readonly rawValues: Uint16Array;
    readonly unit: "degC";
    readonly probeState: number;
    readonly validity: "not-specified";
    readonly clockBasis: "host-receipt";
} : {
    readonly values: Uint16Array;
    readonly invalid: Uint8Array;
    readonly unit: K extends "heartRate" ? "bpm" : "%";
    readonly probeState: number;
    readonly clockBasis: "host-receipt";
};
type Routes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomCheckmePodConnection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Familiar live getters over one native demand request per batch. No timer,hidden cache or automatic measurement/clock command. */
export declare function viatomCheckmePodDevice<const M extends Mapping>(mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>, input: Omit<ViatomCheckmePodOptions, "signal">): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomCheckmePodConnection, Reading, Routes<M>>;
export type ViatomCheckmePodNativeSource = Omit<ViatomCheckmePodOptions, "source" | "signal"> & {
    readonly download?: Omit<ViatomCheckmeLeDownloadOptions, "signal">;
};
export type ViatomCheckmePodLogDeviceOptions = ViatomCheckmePodLogOptions & {
    readonly source: SourceIdentity;
    /** Default256,max4096 complete records. */ readonly batchRecords?: number;
} & ({
    readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
    readonly native?: never;
} | {
    readonly native: ViatomCheckmePodNativeSource;
    readonly open?: never;
});
export interface ViatomCheckmePodAcquisition extends ClassicCheckmeAcquisition<"checkme-pod-classic-v1", ViatomCheckmePodInfoPins> {
}
export type ViatomCheckmePodLogReading = {
    readonly kind: "checkme-pod-log";
    readonly source: SourceIdentity;
    readonly metadata: ViatomCheckmePodLogHeader;
    readonly block: ViatomCheckmePodLogBlock;
} | {
    readonly kind: "checkme-pod-log-profile";
    readonly source: SourceIdentity;
    readonly metadata: ViatomCheckmePodLogHeader;
};
export interface ViatomCheckmePodLogConnection extends ViatomCheckmePodLog {
    acquisition(): ViatomCheckmePodAcquisition | null;
    read(): Promise<ViatomCheckmePodLogReading>;
}
type LogMapping = Omit<Mapping, "ppg">;
type LogData<K> = K extends "profile" ? ViatomCheckmePodLogHeader : K extends "events" ? HealthEventBatch<ViatomCheckmePodLogReading> : {
    readonly values: K extends "temperature" ? Float64Array : Uint8Array;
    readonly invalid: K extends "temperature" ? null : Uint8Array;
    readonly unit: K extends "temperature" ? "degC" : K extends "heartRate" ? "bpm" : "%";
    readonly recordIndices: Uint32Array;
    readonly calendars: readonly ViatomCheckmeCalendar[];
    readonly clockBasis: "record-index";
};
type LogRoutes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomCheckmePodLogConnection, ViatomCheckmePodLogReading> & {
        select(r: ViatomCheckmePodLogReading): LogData<K> | undefined;
    };
};
/** Finite oxi_T file getters from caller bytes or explicit native download/END/close using the canonical classic acquisition helper. */
export declare function viatomCheckmePodLogDevice<const M extends LogMapping>(mapping: M & Record<Exclude<keyof M, keyof LogMapping>, never>, input: ViatomCheckmePodLogDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomCheckmePodLogConnection, ViatomCheckmePodLogReading, LogRoutes<M>>;
export {};
