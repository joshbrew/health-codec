import type { ZeppSnapshot } from './data.mjs';
import type { GoogleDriveArchive, DriveDatasetPlan, DrivePreparedBatch, DriveBatchDescriptor } from './google-drive.mjs';
export interface SensorQueueState {
  schema: 'health-codec.drive.queue.v1'; datasetId: string; deviceId: string;
  pending: { id: string; raw: ZeppSnapshot; receivedAt: number }[]; sent: string[];
  prepared: { ids: string[]; batch: DrivePreparedBatch } | null;
}
/** One atomic state owner per dataset/device. Load may return a retained object; writers must stay serialized. */
export interface SensorQueueStore { load(): Promise<SensorQueueState | null>; save(value: SensorQueueState): Promise<void> }
export interface SensorQueueStatus { pending: number; retryPrepared: boolean }
export interface SensorQueueFlushResult { pending: number; uploaded: number; descriptor?: DriveBatchDescriptor }
export function createSensorDriveQueue(options: { archive: GoogleDriveArchive; dataset: DriveDatasetPlan; deviceId: string; store: SensorQueueStore; maxPending?: number; batchSize?: number }): {
  close(): void;
  enqueue(input: ZeppSnapshot): Promise<{ accepted: true; pending: number; duplicate?: true }>;
  /** Validate and persist up to 32 snapshots together. A failure commits none of the new snapshots. */
  enqueueBatch(inputs: readonly ZeppSnapshot[]): Promise<{ accepted: true; pending: number; duplicate?: true }>;
  /** Validate the selected snapshots and exact prepared FIFO plan before upload. Failed saves leave prior state intact.
   * @throws DriveError with invalid-queue-state, invalid-prepared-batch or invalid-committed-batch when recovery data disagrees.
   */
  flush(): Promise<SensorQueueFlushResult>;
  /** Checks queue/binding/ID metadata without rehashing all queued payloads. Full selected-payload validation belongs to flush. */
  status(): Promise<SensorQueueStatus>;
};
