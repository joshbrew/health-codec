import type { createHealthKit } from 'health-codec/local/health';
import type { DriveRequestHandler } from './google-drive.mjs';

export const healthKitSheetMetrics: readonly [
  'steps', 'heartRate', 'sleep', 'restingHeartRate', 'bloodOxygen', 'respiratoryRate', 'hrvSdnn', 'activeEnergy', 'bodyMass', 'nutrition',
];
export type HealthKitSheetMetric = typeof healthKitSheetMetrics[number];
export interface HealthKitSheetConnection {
  /** Use a stable target user, logical store ID and optional publisher filters across sessions. */
  client: ReturnType<typeof createHealthKit>;
  spreadsheet: string;
  getAccessToken(): Promise<string> | string;
  request?: DriveRequestHandler;
}
/** Returns the UTC backfill lower bound committed to the workbook, if any. */
export function readHealthKitSheetStart(options: HealthKitSheetConnection & { signal?: AbortSignal }): Promise<number | null>;
export interface HealthKitSheetSyncResult {
  pages: number;
  /** Number of changed records, including deletions. */
  written: number;
  /** Number of replacement rows written. Deletions are reflected in written. */
  rows: number;
  pending: boolean;
  /** Metrics that returned an empty page. HealthKit does not disclose per-type read authorization. */
  emptyMetrics: HealthKitSheetMetric[];
}
/** Publish the selected HealthKit records to an owner-only workbook. Verify Drive permissions before syncing. */
export function createHealthKitSheetPublisher(options: HealthKitSheetConnection & {
  fromTimeMs: number;
  /** Defaults to steps, heart rate and sleep stages. */
  metrics?: readonly HealthKitSheetMetric[];
  clock?(): number;
}): { sync(options?: { signal?: AbortSignal; maxPages?: number }): Promise<HealthKitSheetSyncResult> };
