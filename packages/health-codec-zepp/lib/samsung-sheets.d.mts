import type { createHealthConnect } from 'health-codec/local/health';
import type { DriveRequestHandler } from './google-drive.mjs';

export const samsungOrigin: 'com.sec.android.app.shealth';
export const samsungSheetMetrics: readonly ['steps', 'heartRate', 'sleep', 'bloodOxygen', 'nutrition'];
export type SamsungSheetMetric = typeof samsungSheetMetrics[number];
export function readSamsungSheetStart(options: {
  client: ReturnType<typeof createHealthConnect>; spreadsheet: string; getAccessToken(): Promise<string> | string;
  request?: DriveRequestHandler; signal?: AbortSignal;
}): Promise<number | null>;
export interface SamsungSheetSyncResult {
  pages: number;
  written: number;
  rows: number;
  pending: boolean;
  missingPermissions: SamsungSheetMetric[];
}
/** Use a Samsung-only Health Connect client. The authenticated caller must own the dedicated destination workbook. */
export function createSamsungSheetPublisher(options: {
  client: ReturnType<typeof createHealthConnect>;
  spreadsheet: string;
  fromTimeMs: number;
  metrics?: readonly SamsungSheetMetric[];
  getAccessToken(): Promise<string> | string;
  request?: DriveRequestHandler;
  clock?(): number;
}): { sync(options?: { signal?: AbortSignal; maxPages?: number }): Promise<SamsungSheetSyncResult> };
