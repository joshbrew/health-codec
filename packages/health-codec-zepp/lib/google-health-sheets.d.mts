import type { CloudRecord, CloudAccount } from 'health-codec/cloud';
import type { DriveRequestHandler } from './google-drive.mjs';
import type { WearableSheetRow } from './google-sheets.mjs';

export const googleHealthSheetMetrics: readonly ['steps', 'heart-rate', 'heart-rate-variability', 'sleep', 'oxygen-saturation', 'nutrition-log', 'hydration-log'];
export type GoogleHealthSheetMetric = typeof googleHealthSheetMetrics[number];
export type GoogleHealthWindow = { readonly windowId: string; readonly dataType: string; readonly points: readonly unknown[]; readonly range?: unknown } &
  ({ readonly status: 'complete'; readonly view: string } | { readonly status: 'updating' });
export function projectGoogleHealthWindow(window: GoogleHealthWindow, accountAlias: string): Promise<{
  windowId: string; rows: WearableSheetRow[]; missingClock: number;
}>;
export interface GoogleHealthSheetState {
  schema: 'health-codec.google-health.sheet-cursors.v1';
  binding: string;
  after: Partial<Record<GoogleHealthSheetMetric, number>>;
  work: Partial<Record<GoogleHealthSheetMetric, { watermark: number; completed: string[]; blocks?: Record<string, string[]> }>>;
}
export interface GoogleHealthSheetSyncResult {
  written: number; unchanged: number; rows: number; missingClock: number; pending: boolean; waitingForPages: boolean;
}
export interface GoogleHealthSheetPublisher {
  sync(options: {
    spreadsheet: string; getAccessToken(): Promise<string> | string; request?: DriveRequestHandler; signal?: AbortSignal; maxWindows?: number;
  }): Promise<GoogleHealthSheetSyncResult>;
}
export function createGoogleHealthSheetPublisher(options: {
  engine: {
    status(auth: { principalId: string; accountId: string }): Promise<{ account: CloudAccount }>;
    read(auth: { principalId: string; accountId: string; metric: string; after: number; limit: number }): Promise<{ records: CloudRecord[]; after: number }>;
  };
  principalId: string;
  accountId: string;
  ownerId: string;
  targetUserId: string;
  metrics: readonly GoogleHealthSheetMetric[];
  scopesByMetric?: Readonly<Partial<Record<GoogleHealthSheetMetric, string>>>;
  store: { load(): Promise<GoogleHealthSheetState | null>; save(state: GoogleHealthSheetState): Promise<void> };
  assembleWindows?(records: readonly CloudRecord[]): readonly GoogleHealthWindow[] | Promise<readonly GoogleHealthWindow[]>;
}): GoogleHealthSheetPublisher;
