import type { ZeppSnapshot, ZeppCapture, ZeppMetric } from './data.mjs';
export interface DriveRequest {
  readonly url: string; readonly method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; readonly headers?: Readonly<Record<string, string>>;
  readonly body?: string; readonly format?: 'text';
  /** Caller cancellation; custom adapters must forward it to transport/body reads alongside their deadline. */
  readonly signal?: AbortSignal;
}
/** Host adapter must enforce HTTPS Google origin, no redirects/cookies, finite byte/deadline limits, sanitized HTTP errors and an unchanged account session. */
export type DriveRequestHandler = (input: DriveRequest) => Promise<{ data: unknown }>;
export class DriveError extends Error { readonly code: string; readonly status?: number; readonly retryAfterMs?: number; constructor(code: string, status?: number, retryAfterMs?: number) }
export interface DriveDatasetPlan { readonly datasetId: string; readonly folderId: string; readonly manifestId: string; readonly createdAt: number }
export interface DriveBatchDescriptor { readonly fileId: string; readonly sha256: string; readonly count: number; readonly startTimeMs: number; readonly endTimeMs: number; readonly resourceKey?: string }
export interface DrivePreparedBatch extends DriveBatchDescriptor { readonly datasetId: string; readonly text: string }
export interface DriveManifestLink { readonly fileId: string; readonly sha256: string; readonly resourceKey?: string }
export interface DriveRotationPlan extends DriveManifestLink { readonly datasetId: string; readonly text: string }
export interface DriveRecord {
  readonly id: string; readonly observedAt: number; readonly receivedAt: number;
  readonly source: { readonly provider: 'zepp-os'; readonly deviceId: string; readonly capture: ZeppCapture };
  readonly data: ZeppSnapshot; readonly summary: ReturnType<typeof import('./data.mjs').summarizeSnapshot>;
}
export interface DriveBatch { readonly schema: 'health-codec.drive.batch.v1'; readonly datasetId: string; readonly records: readonly DriveRecord[] }
export interface DriveManifest {
  readonly schema: 'health-codec.drive.dataset.v1'; readonly datasetId: string; readonly folderId: string; readonly createdAt: number;
  readonly source: 'zepp-os'; readonly units: Readonly<Record<string, string>>; readonly batches: readonly DriveBatchDescriptor[];
  readonly previous?: DriveManifestLink;
}
export interface DrivePermission { readonly id: string; readonly type: 'user' | 'group' | 'domain' | 'anyone'; readonly role: 'owner' | 'writer' | 'reader' | 'commenter'; readonly emailAddress?: string; readonly allowFileDiscovery?: boolean; readonly permissionDetails?: readonly { inherited?: boolean; inheritedFrom?: string; role?: string }[] }
export interface DriveFile { readonly id: string; readonly name?: string; readonly mimeType?: string; readonly parents?: readonly string[]; readonly resourceKey?: string; readonly webViewLink?: string; readonly owners?: readonly { permissionId?: string; me?: boolean }[]; readonly capabilities?: { canEdit?: boolean; canShare?: boolean }; readonly appProperties?: Readonly<Record<string, string>>; readonly trashed?: boolean }
export interface DriveAccount { readonly permissionId: string; readonly displayName?: string; readonly emailAddress?: string }
export function createDriveFetchRequest(options?: { fetch?: typeof globalThis.fetch; maxBytes?: number; timeoutMs?: number; sheets?: boolean; calendar?: boolean }): DriveRequestHandler;
export interface GoogleDriveArchive {
  /** Abort active transport and fence all further operations. Safe to call repeatedly. */
  close(): void;
  getAccount(): Promise<DriveAccount>;
  /** Persist the generated IDs before creating files. One owner/writer per dataset. */
  prepareDataset(): Promise<DriveDatasetPlan>;
  createDataset(plan: DriveDatasetPlan, name?: string): Promise<DriveDatasetPlan>;
  prepareBatch(dataset: DriveDatasetPlan, snapshots: readonly ZeppSnapshot[], options: { deviceId: string; receivedAt?: number | readonly number[] }): Promise<DrivePreparedBatch>;
  /** Persist before commit; retry the same immutable plan after an uncertain result. A host lock serializes writers; there is no distributed transaction. */
  commitBatch(dataset: DriveDatasetPlan, batch: DrivePreparedBatch): Promise<DriveBatchDescriptor>;
  getManifest(dataset: DriveDatasetPlan): Promise<DriveManifest>;
  /** Persist this exact immutable plan before commit. Dataset/root/folder identities remain stable. */
  prepareRotation(dataset: DriveDatasetPlan): Promise<DriveRotationPlan>;
  commitRotation(dataset: DriveDatasetPlan, plan: DriveRotationPlan): Promise<DriveManifest>;
  getHistoryManifest(dataset: DriveDatasetPlan, page: DriveManifestLink): Promise<DriveManifest>;
  /** Resolves the owner-bound app spreadsheet in the archive folder, optionally provisioning it. */
  wearableSpreadsheet(dataset: DriveDatasetPlan, options: { create: true; id?: string; part?: number }): Promise<string>;
  wearableSpreadsheet(dataset: DriveDatasetPlan, options?: { create?: boolean; id?: string; part?: number }): Promise<string | null>;
  /** Verifies the owner and owner-only permissions for the dedicated provider workbook. */
  privateWearableSpreadsheet(provider: 'google-health' | 'samsung-health' | 'healthkit', options?: { create?: boolean; id?: string }): Promise<string>;
  getSharing(dataset: DriveDatasetPlan): Promise<{ permissions: readonly DrivePermission[]; folder: DriveFile; index: DriveFile }>;
  shareWith(dataset: DriveDatasetPlan, input: { email: string; role?: 'reader' | 'writer' }): Promise<DrivePermission>;
  /** Folder grant covers existing and future files. Removing it preserves named/domain/inherited access and already downloaded copies. */
  setPublic(dataset: DriveDatasetPlan, enabled: boolean): Promise<DrivePermission | { publicPermissionRemoved: true; permissions: readonly DrivePermission[] }>;
  revokeRecipient(dataset: DriveDatasetPlan, permissionId: string): Promise<void>;
}
/** A token callback must remain bound to expectedPermissionId. Close the archive before sign-out or account changes. */
export function createGoogleDriveArchive(options: { request?: DriveRequestHandler; getAccessToken(): Promise<string>; expectedPermissionId: string; maxBatches?: number }): GoogleDriveArchive;
export function validateManifest(input: unknown): DriveManifest;
export function parseDriveManifest(text: string, expectedSha256: string, dataset?: Pick<DriveDatasetPlan, 'datasetId' | 'folderId'>): Promise<DriveManifest>;
/** Demand-driven, hash-checked history traversal; detects cycles and bounds total pages. */
export function walkDriveManifests(options: { manifest: DriveManifest; readPage(page: DriveManifestLink): Promise<string> | string; maxPages?: number }): AsyncGenerator<DriveManifest>;
/** Public permission is still required. An API key identifies the reading app and does not grant private file access. */
export function readPublicDriveFile(input: { fileId: string; apiKey: string; resourceKey?: string; signal?: AbortSignal; request?: DriveRequestHandler }): Promise<string>;
export function readGoogleDriveFile(input: { fileId: string; accessToken: string; resourceKey?: string; signal?: AbortSignal; request?: DriveRequestHandler }): Promise<string>;
export function parseDriveBatch(text: string, expectedSha256: string): Promise<DriveBatch>;
export interface ZeppDriveRow {
  /** Stable under retries. Equal timestamps can have different row IDs. */
  readonly id: string;
  readonly recordId: string;
  readonly observedAt: number;
  readonly provider: 'zepp-os';
  readonly deviceId: string;
  readonly deviceType: 'watch';
  readonly deviceModel?: string;
  readonly deviceCode?: number;
  readonly capture: ZeppCapture;
  readonly metric: ZeppMetric;
  readonly bpm?: number;
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly latitude?: number;
  readonly longitude?: number;
  readonly pressureHpa?: number;
  readonly altitudeM?: number;
  readonly headingDegrees?: number;
  /** Original snapshot fields for the given metric as one JSON cell. */
  readonly nativeJson?: string;
  readonly dropped?: number;
}
/** Accepts a hash-verified batch. Sparse rows are ordered by observation time and retain every callback. */
export function driveBatchRows(batch: DriveBatch): readonly ZeppDriveRow[];
