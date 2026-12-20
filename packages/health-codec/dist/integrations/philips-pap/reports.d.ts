import type { PhilipsPrs1Selector, PhilipsPrs1Chunk } from "./types.js";
import type { PhilipsReportKind, PhilipsReportProfile, PhilipsReportProfileFor, PhilipsReportLimits, PhilipsReportDeviceOptions, PhilipsReportConnection, PhilipsReportReading, PhilipsReportBatch } from "./report-types.js";
export { philipsReportProfiles } from "./report-profiles.js";
declare const limits: (options: PhilipsReportLimits) => {
    maxRecords: number;
    maxSettings: number;
};
export declare function decodePhilipsReport<K extends PhilipsReportKind, P extends PhilipsReportProfile>(kind: K, profile: P, chunk: PhilipsPrs1Chunk, options: ReturnType<typeof limits>): PhilipsReportBatch<K, P>;
/** Native selected fixed/V3 F0 summary/compliance and F5 ASV/F3 ventilator summary cursor. Header-only setup;each demanded CRC-checked chunk yields ordered records/settings.
 * Unknown size-declared records remain opaque and fence relative timing. No inferred counters,clinical events,night merge or configuration writes.
 */
export declare function connectPhilipsReports<Input, const K extends PhilipsReportKind, const P extends PhilipsReportProfileFor<K>, const S extends PhilipsPrs1Selector = {}>(kind: K, profile: P, input: Input, inputOptions: PhilipsReportDeviceOptions<Input, S>, signal: AbortSignal): PhilipsReportConnection<K, P, S>;
/** Finite getProfile/stream('profile') with native .api.connection().metadata/read/close. Reported settings never become measured pressure/sleep/events.
 * Every pull advances one shared cursor;raw carries the complete checked original chunk/source with all unknown/duplicate record bytes.
 */
export declare function philipsReportsDevice<Input = undefined, const K extends PhilipsReportKind = PhilipsReportKind, const P extends PhilipsReportProfileFor<K> = PhilipsReportProfileFor<K>, const S extends PhilipsPrs1Selector = {}>(kind: K, profile: P, inputOptions: PhilipsReportDeviceOptions<Input, S>): import("../../api/pull.js").PullDeviceDefinition<Input, PhilipsReportConnection<K, P, S>, PhilipsReportReading<K, P, S>, {
    profile: {
        read: (c: PhilipsReportConnection<K, P, S>) => Promise<PhilipsReportReading<K, P, S>>;
        select: (r: PhilipsReportReading<K, P, S>) => PhilipsReportBatch<K, P> | null;
    };
}>;
