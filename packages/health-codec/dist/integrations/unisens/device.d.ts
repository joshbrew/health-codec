import { type SourceIdentity } from "../../core/index.js";
import { type PullDeviceDefinition, type PullRoute } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { type UnisensBlock, type UnisensDataType, type UnisensNumericBlock, type UnisensSource, type UnisensOptions, type UnisensRecording } from "./types.js";
export type UnisensMetric = "eeg" | "ecg" | "eog" | "emg" | "ppg" | "eda" | "temperature" | "pressure" | "bloodPressure" | "respiration" | "heartRate" | "hrv" | "oxygenSaturation" | "accelerometer" | "gyroscope" | "magnetometer" | "activity" | "power" | "nirs";
export interface UnisensSelection {
    readonly id: string;
    readonly dataType?: UnisensDataType;
    readonly channels?: readonly {
        readonly index: number;
        readonly name: string;
    }[];
    readonly fromRow?: number;
    readonly toRow?: number;
}
export type UnisensMapping = {
    readonly [K in UnisensMetric]?: UnisensSelection;
} & {
    readonly events?: UnisensSelection;
};
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Pin<S> = S extends {
    dataType: infer T extends UnisensDataType;
} ? T : UnisensDataType;
export interface UnisensReading {
    readonly source: Readonly<SourceIdentity>;
    readonly block: UnisensBlock;
}
export interface UnisensConnection extends UnisensRecording {
    /** A completed cursor returns an empty done=true block without polling or rereading the file. */
    read(id: string): Promise<UnisensReading>;
}
export type UnisensRoutes<M extends UnisensMapping> = {
    readonly [K in Keys<M>]: PullRoute<UnisensConnection, UnisensReading> & {
        select(r: UnisensReading): K extends "events" ? HealthEventBatch<UnisensReading> | undefined : UnisensNumericBlock<Pin<M[K]>> | undefined;
    };
};
export interface UnisensDeviceOptions {
    readonly source: SourceIdentity;
    readonly open: (signal: AbortSignal) => UnisensSource | Promise<UnisensSource>;
    readonly parser?: Omit<UnisensOptions, "signal">;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
}
/** One reader per manifest entry;different rates are never merged. Pins generate exact sample-array hints and are checked before common readiness. */
export declare function unisensDevice<const M extends UnisensMapping>(mapping: M, input: UnisensDeviceOptions): PullDeviceDefinition<Record<string, never>, UnisensConnection, UnisensReading, UnisensRoutes<M>>;
export {};
