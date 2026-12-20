import type { DriveRequestHandler } from './google-drive.mjs';

/** Provider and device IDs identify the origin independently of the common metric. */
export interface WearableSource {
  readonly provider: string;
  readonly deviceId: string;
  readonly deviceType: string;
  readonly deviceModel?: string;
}
export interface WearableSheetRow extends WearableSource {
  readonly id: string;
  readonly observedAt: number;
  readonly metric: string;
  readonly value?: number;
  readonly unit?: string;
  readonly deviceCode?: number;
  readonly capture?: string;
  readonly recordId?: string;
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly latitude?: number;
  readonly longitude?: number;
  readonly pressureHpa?: number;
  readonly altitudeM?: number;
  readonly headingDegrees?: number;
  readonly dropped?: number;
  readonly nativeJson?: string;
}
export interface WearableSheetResult {
  /** Display name reported by Google Sheets, when available. */
  readonly title?: string;
  readonly rows: readonly WearableSheetRow[];
  readonly matches: number;
  readonly metrics: readonly string[];
  readonly sources: readonly WearableSource[];
}
export const wearableColumns: readonly (keyof WearableSheetRow)[];
export const wearableLastColumn: 'V';
export const wearableSyncTab: 'Health Codec sync';
export const cloudSyncTab: 'Health Codec cloud sync';
export function wearableDayTitle(time: number): string;
export function cloudDayTitle(time: number): string;
export function spreadsheetId(input: string): string;
export interface WearableSheetTab {
  readonly sheetId: number;
  readonly title: string;
  readonly hidden?: boolean;
  readonly gridProperties?: { readonly rowCount: number; readonly columnCount: number };
}
export interface WearableSheetClient {
  describe(includeTitle?: boolean): Promise<{ tabs: Map<string, WearableSheetTab>; title: string }>;
  metadata(): Promise<Map<string, WearableSheetTab>>;
  /** Unformatted cell rows; empty trailing rows and columns are omitted by Sheets. */
  values(range: string): Promise<unknown[][]>;
  /** One request, results in input range order. Values remain unformatted rows. */
  valuesMany(ranges: readonly string[]): Promise<unknown[][][]>;
  /** Native Sheets structural requests, retaining access to provider-specific operations. */
  structure(requests: readonly Readonly<Record<string, unknown>>[]): Promise<unknown>;
  /** Commit these ranges together using RAW input. */
  write(data: readonly { readonly range: string; readonly values: readonly (readonly (string | number | boolean | null)[])[] }[]): Promise<unknown>;
}
export function wearableSheetClient(options: {
  id: string;
  getAccessToken(): Promise<string> | string;
  request?: DriveRequestHandler;
  signal?: AbortSignal;
}): WearableSheetClient;
export function wearableRowFromCells(cells: readonly unknown[]): WearableSheetRow | null;
/** Inclusive start, exclusive end, up to seven days. Rows are newest first with deterministic ties. */
export function readWearableSheet(options: {
  spreadsheet: string;
  getAccessToken(): Promise<string> | string;
  request?: DriveRequestHandler;
  signal?: AbortSignal;
  fromTimeMs: number;
  toTimeMs: number;
  metric?: string;
  provider?: string;
  deviceId?: string;
  limit?: number;
  /** Return the newest row per local day. Requires exact provider/deviceId/metric; raw rows and clocks remain unchanged. */
  latestPerDayTimezone?: string;
}): Promise<WearableSheetResult>;
