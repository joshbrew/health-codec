import type { MindrayAseriesObservationReport, MindrayAseriesObservation, MindrayAseriesWaveform } from "./observations-types.js";
import type { MindrayAseriesAlertReport } from "./alerts-types.js";
import type { MindrayAseriesSerialReport } from "./serial-feed.js";
export type MindrayAseriesReport = MindrayAseriesObservationReport | MindrayAseriesAlertReport | MindrayAseriesSerialReport;
/** A complete native report or explicit checked source exhaustion. No null/empty-read polling convention.
 * receivedTimeMs is host receipt evidence in native,not an inferred acquisition timestamp. */
export type MindrayAseriesReading<Native = unknown, Report extends MindrayAseriesReport = MindrayAseriesReport> = {
    readonly done: false;
    readonly report: Report;
    readonly native: Native;
} | {
    readonly done: true;
    readonly report: null;
    readonly native: null;
};
/** Host-authorized demand-driven feed. Implementations must bound/cancel reads and close,
 * preserve forced cleanup evidence,and retain full native access on their own api.
 * Core adds no backend,queue,reconnection,ACK or background drain. */
export interface MindrayAseriesConnection<Native = unknown, Report extends MindrayAseriesReport = MindrayAseriesReport> {
    readonly closed: boolean;
    readonly ready?: Promise<unknown>;
    read(): Promise<MindrayAseriesReading<Native, Report>>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export type MindrayAseriesMetric = "respiration" | "pressure" | "weight";
export interface MindrayAseriesMetricData {
    /** Untouched native observations,including invalid/demo/status/units/time. No values are converted or silently excluded for quality. */
    readonly observations: readonly MindrayAseriesObservation[];
    readonly waveforms: readonly MindrayAseriesWaveform[];
}
export type MindrayAseriesSelection<K extends MindrayAseriesMetric> = {
    readonly done: boolean;
} & {
    readonly [M in K]: MindrayAseriesMetricData;
};
export type MindrayAseriesMetricBatch = MindrayAseriesMetricData & {
    readonly done: boolean;
};
/** Complete owned Ethernet-wrapper cleanup,including the cursor/read operation,not just socket close.
 * native retains the exact transport receipt when it settled before the wrapper deadline.
 * A frozen forced result never becomes confirmed after late completion. */
export interface MindrayAseriesEthernetCloseReport<Native = unknown> {
    readonly forced: boolean;
    readonly transportClosed: boolean;
    readonly cursorSettled: boolean;
    readonly readSettled: boolean;
    readonly native: Native | undefined;
    readonly nativeAcquisitionStopped: false;
}
