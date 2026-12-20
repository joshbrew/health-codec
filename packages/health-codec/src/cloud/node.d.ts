import type { CloudStore, CloudStoreOperations } from './types.js';
export interface NodeCloudStoreOptions {
  /** Dedicated absolute SQLite path, or :memory: for tests. Parent directory must already exist. */
  path: string;
  /** Exactly 32 bytes, supplied by the host's secret manager. Never written to the database. */
  encryptionKey: Uint8Array;
  maxAccounts?: number;
  maxJobs?: number;
  maxRecords?: number;
  /** Ciphertext payload budget for latest records (default 256 MiB), independent of row count. */
  maxRecordBytes?: number;
  maxEvents?: number;
  maxOAuthTransactions?: number;
  maxPendingRequests?: number;
  operationTimeoutMs?: number;
}
export interface NodeCloudStore extends CloudStore {
  invoke<K extends keyof CloudStoreOperations>(operation: K, input: CloudStoreOperations[K]['input']): Promise<CloudStoreOperations[K]['output']>;
  close(): Promise<void>;
}
/** Node >=22.18. SQLite/encryption execute in an owned worker; no native package dependencies. */
export function createNodeCloudStore(options: NodeCloudStoreOptions): Promise<NodeCloudStore>;
