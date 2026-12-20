import type { PhilipsSessionOptions, PhilipsSessionHost, PhilipsSessionReport, PhilipsSessionsDeviceOptions, PhilipsSessionsConnection } from "./session-types.js";
/** Snapshot/validate exact host selections at registration as well as direct collection. No I/O or filename-session assumptions. */
export declare function preparePhilipsSessions(host: PhilipsSessionHost, input: PhilipsSessionOptions): Readonly<{
    input: Readonly<{
        clock: "shared-device-reported-seconds";
        signal?: AbortSignal;
        timeoutMs?: number;
        closeTimeoutMs?: number;
        operationTimeoutMs?: number;
        maxFiles?: number;
        maxChunks?: number;
        maxNativeBytes?: number;
        maxReportRecords?: number;
        maxSettings?: number;
        maxAssociations?: number;
        maxComparisons?: number;
        anchorPaths: readonly any[];
        paths: readonly any[];
        parser: Readonly<{
            maxFileBytes?: number;
            maxChunks?: number;
            maxChunkBytes?: number;
            maxHeaderBytes?: number;
            maxSignals?: number;
            maxHeaderEntries?: number;
        }>;
    }>;
    anchorPaths: readonly any[];
    paths: readonly any[];
    clock: "shared-device-reported-seconds";
    signal: AbortSignal | undefined;
    parser: Readonly<{
        maxFileBytes?: number;
        maxChunks?: number;
        maxChunkBytes?: number;
        maxHeaderBytes?: number;
        maxSignals?: number;
        maxHeaderEntries?: number;
    }>;
    maxFiles: number;
    maxChunks: number;
    maxNativeBytes: number;
    maxReportRecords: number;
    maxSettings: number;
    maxAssociations: number;
    maxComparisons: number;
    timeoutMs: number;
    closeTimeoutMs: number;
    operationTimeoutMs: number;
    machinePath: string;
    all: readonly any[];
}>;
/** Full strict-EOF collection through card-pinned canonical file owners. No rescan,merge,dedup,UTC repair or properties-to-owner assignment. */
export declare function collectPhilipsSessions(host: PhilipsSessionHost, input: PhilipsSessionOptions): Promise<PhilipsSessionReport>;
/** Finite getProfile plus canonical native connection;load is host-pinned,not remote setup. All selected file cleanup acknowledges before readiness. */
export declare function philipsSessionsDevice(options: PhilipsSessionsDeviceOptions): import("../../api/pull.js").PullDeviceDefinition<undefined, PhilipsSessionsConnection, PhilipsSessionReport, {
    profile: {
        read: (c: PhilipsSessionsConnection) => Promise<PhilipsSessionReport>;
        select: (r: PhilipsSessionReport) => PhilipsSessionReport;
    };
}>;
