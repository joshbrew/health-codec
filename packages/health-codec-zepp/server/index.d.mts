import type { DriveRequestHandler, DriveDatasetPlan } from '../lib/google-drive.mjs';
import type { ZeppSnapshot } from '../lib/data.mjs';
import type { GoogleHealthSheetPublisher, GoogleHealthSheetSyncResult } from '../lib/google-health-sheets.mjs';
import type { SensorQueueStatus } from '../lib/queue.mjs';
import type { CalendarAuthorization, CalendarNotice, CalendarChange, CalendarDeliveryStatus } from '../lib/calendar-delivery.mjs';
export interface AtomicStore<T> { load(): Promise<T | null>; save(value: T | null): Promise<void> }
export function createEncryptedStateFile<T>(path: string, key: Uint8Array): AtomicStore<T>;
export function createMemoryState<T>(): AtomicStore<T>;
export interface ReceivedSnapshot { readonly source: 'zepp-os'; readonly receivedAt: number; readonly raw: ZeppSnapshot }
export interface Receiver {
  readonly url: string;
  /** Ingest capability. Share only with the authorized companion, never a public reader. */
  readonly token: string;
  latest(): ReceivedSnapshot | undefined; size(): number; close(): Promise<void>;
}
export interface GoogleHost extends Receiver {
  readonly dashboardUrl: string; readonly durable: boolean;
  readonly ownerId: string | null;
  status(): Promise<GoogleHostStatus>;
  /** Durable host receipt, not a Drive commit. Shared by loopback and TLS ingress. */
  acceptSnapshots(snapshots: readonly ZeppSnapshot[], context?: SnapshotReceiptContext): Promise<{ storage: 'queued'; accepted: true; duplicate?: true; pending: number }>;
  notify(notice: CalendarNotice, principal: string): Promise<CalendarChange>;
  cancelNotice(id: string, principal: string): Promise<CalendarChange>;
  acknowledgeNotice(id: string, principal: string): Promise<CalendarChange>;
  flushCalendar(): Promise<{ delivered: number; pending: number }>;
  /** Idempotent: aborts transports, stops timers/listener and awaits admitted work before resolving.
   * Await before reopening the same durable directory. Custom adapters must honor signals and deadlines.
   */
  close(): Promise<void>;
}
/** Private `/api/status` pipeline diagnostics. Dates use host UTC milliseconds; no provider response bodies or credentials. */
export interface GoogleHostSyncStatus {
  readonly state: 'paused' | 'idle' | 'scheduled' | 'running' | 'retrying' | 'blocked' | 'closed';
  /** Failed work attempts since the last success/reset; host contention is not counted. */
  readonly failures: number;
  /** Earliest scheduled host time, including any provider retry delay. */
  readonly dueAtMs?: number;
  readonly code?: string;
  readonly lastSuccessAtMs?: number;
}
export interface GoogleHostOperationError { readonly error: string; readonly retryAfterMs?: number }
/** Expected response from the authenticated loopback host's GET /api/status. */
export interface GoogleHostStatus {
  readonly connection: GoogleHostSyncStatus;
  readonly freshness: HarvestFreshness | { readonly state: 'unavailable'; readonly error?: string };
  readonly calendar: (Partial<CalendarDeliveryStatus> & { readonly busy?: true; readonly stateError?: string; readonly error: string; readonly retry: GoogleHostSyncStatus }) | null;
  readonly configured: boolean;
  readonly connected: boolean;
  readonly profile: { readonly name?: string; readonly email?: string } | null;
  readonly dataset: DriveDatasetPlan | null;
  readonly pending: Readonly<SensorQueueStatus> | { readonly busy: true } | { readonly error: string } | null;
  readonly lastError: string;
  readonly drive: GoogleHostSyncStatus;
  readonly sheets: {
    readonly id: string | null; readonly enabled: boolean;
    /** Files remaining at the latest successful pass; null before the first pass. */
    readonly pending: number | null;
    readonly error: string; readonly retry: GoogleHostSyncStatus;
  };
  readonly googleHealth: {
    readonly id: string | null; readonly enabled: boolean; readonly canConnect: boolean; readonly connected: boolean;
    readonly metrics: readonly string[]; readonly acquisition: readonly GoogleHealthAcquisition[];
    readonly accountState: 'unlinked' | 'active' | 'revoked' | 'reauthorization-required' | 'unavailable' | null;
    readonly result: GoogleHealthSheetSyncResult | null; readonly error: string; readonly retry: GoogleHostSyncStatus;
  } | null;
  readonly durable: boolean;
  /** Browser-session control nonce; never pass it to the watch's ingest route. */
  readonly csrf: string;
}
/** Host-owned OAuth coordinator, supplied instead of loading the optional Google login SDK. */
export interface GoogleHostSession {
  readonly configured: boolean;
  profile(): Promise<{ sub: string; name?: string; email?: string } | null> | { sub: string; name?: string; email?: string } | null;
  accessToken(): Promise<string> | string;
  begin(): Promise<string> | string;
  complete(input: { code: string | null; state: string | null }): unknown;
  disconnect(): Promise<void> | void;
}
export interface GoogleHealthAcquisition {
  readonly metric: string;
  readonly state: 'reauthorization-required' | 'disconnected' | 'missing-grant' | 'unscheduled' | 'blocked' | 'retrying' | 'scheduled';
  /** Earliest scheduled time. Provider limits and queued jobs can delay acquisition. */
  readonly dueAtMs?: number;
  readonly code?: string | null;
}
/** Single-owner loopback demonstration host, not a multi-tenant internet server. Tokens never leave the host. */
export interface GoogleHostOptions {
  port?: number; dataDirectory?: string; stateKey?: Uint8Array; clientId?: string; clientSecret?: string;
  request?: DriveRequestHandler; flushIntervalMs?: number;
  session?: GoogleHostSession;
  /** Owner-only Calendar and CalendarList scopes are requested only when enabled.
   * A custom authorize callback replaces the default policy and is rechecked during delivery.
   * Denied queued work becomes withheld until explicitly reapproved/re-enqueued.
   */
  calendar?: { calendarId?: string; authorize?(context: CalendarAuthorization): Promise<boolean> | boolean };
  rotateAtBatches?: number; maxWorkbookCells?: number; expectedIntervalMs?: number; staleAfterMs?: number;
  /** Opt-in publisher for an already-authorized Google Health account. Host polls the publisher; the supplied cloud engine owns acquisition. */
  googleHealth?: {
    publisher: GoogleHealthSheetPublisher; everyMs?: number;
    begin?(): Promise<string>;
    complete?(input: { code: string | null; state: string | null }): Promise<void>;
    status?(): Promise<{ connected: boolean; metrics: readonly string[]; accountState?: 'unlinked' | 'active' | 'revoked' | 'reauthorization-required';
      acquisition?: readonly GoogleHealthAcquisition[] }>;
    disconnect?(): Promise<void>;
  };
}
export function startGoogleHost(options?: GoogleHostOptions): Promise<GoogleHost>;
export interface SnapshotReceiptContext {
  /** Unverified companion clock report; separate from server persistence and Google commit clocks. */
  readonly phonePersistedAtMs?: number;
}
export interface HarvestFreshness {
  readonly schema: 'health-codec.harvest.telemetry.v1'; readonly received: number; readonly estimatedMissedIntervals: number;
  readonly lastCapturedAtMs?: number; readonly lastReportedCaptureAtMs?: number; readonly lastHostPersistedAtMs?: number;
  readonly reportedPhonePersistedAtMs?: number; readonly lastDriveCommittedAtMs?: number; readonly lastSheetsCommittedAtMs?: number;
  readonly expectedIntervalMs: number; readonly staleAfterMs: number; readonly captureAgeMs: number | null;
  readonly state: 'waiting' | 'fresh' | 'stale' | 'clock-skew'; readonly pending: number | null;
  readonly capacity: 128; readonly atCapacity: boolean | null; readonly phonePersistenceReported: boolean; readonly error?: string;
}
export interface HostedService { readonly host: GoogleHost; readonly ingressUrl: string; close(): Promise<void> }
/** Encrypted single-owner service with OS directory lease and separate ingest/reviewer capabilities.
 * TLS proxy exposes ingress only; never proxy the cookie/CSRF control listener.
 */
export function startHostedService(options: Omit<GoogleHostOptions, 'stateKey' | 'dataDirectory'> & {
  stateKey: Uint8Array; dataDirectory: string; ingressPort?: number;
  /** Separate 32-byte hex capability for trusted backend notices; requires calendar; never install on the watch/phone. */
  reviewerToken?: string; freshnessNotifications?: boolean; onMonitorError?(code: string): void;
}): Promise<HostedService>;
export interface HarvestSoakReport {
  readonly schema: 'health-codec.harvest.soak.v1'; readonly startedAtMs: number; readonly endedAtMs: number;
  readonly samples: number; readonly staleSamples: number; readonly clockSkewSamples: number; readonly unavailableSamples: number;
  readonly maxPending: number; readonly maxCaptureAgeMs: number; readonly blockedPipelineSamples: number;
  readonly recent: readonly { readonly atMs: number; readonly freshness: HarvestFreshness['state'] | 'unavailable'; readonly pending: number | null;
    readonly connection: GoogleHostSyncStatus['state'] | null;
    readonly drive: GoogleHostSyncStatus['state']; readonly sheets: GoogleHostSyncStatus['state']; readonly calendar: GoogleHostSyncStatus['state'] | null }[];
  readonly interrupted?: boolean;
}
/** Observations only: a synthetic report does not establish physical/background delivery acceptance. */
export function runHarvestSoak(options: { host: Pick<GoogleHost, 'status'>; durationMs?: number; everyMs?: number; signal?: AbortSignal;
  onSample?(report: HarvestSoakReport): void | Promise<void>; now?: () => number }): Promise<HarvestSoakReport>;
/** An awaited sink owns storage, authentication and routing; acknowledgement follows successful sink persistence. */
export function startReceiver(options?: {
  port?: number; token?: string; maxBytes?: number; capacity?: number;
  sink?(snapshot: ReceivedSnapshot): Promise<{ storage: string; [key: string]: unknown }>;
  /** Receives the whole validated request in one call and owns atomic persistence. Takes precedence over sink. */
  sinkBatch?(snapshots: readonly ReceivedSnapshot[], context: SnapshotReceiptContext): Promise<{ storage: string; [key: string]: unknown }>;
}): Promise<Receiver>;
