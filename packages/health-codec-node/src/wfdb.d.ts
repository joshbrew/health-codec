import { wfdbDevice as definition } from "health-codec/files/wfdb";
import type { HealthEventBatch } from "health-codec/api";
import type {
  WfdbRecording,
  WfdbLimits,
  WfdbNativeAnnotationRecord,
  WfdbAhaFormat,
  WfdbManifest,
} from "health-codec/files/wfdb";
export interface WfdbFileInput {
  /** Host-authorized absolute path only. No sibling/path/URL inference from header contents. */ readonly headerPath: string;
  readonly signalFiles?: Readonly<Record<string, string>>;
  readonly segments?: Readonly<Record<string, WfdbFileInput>>;
  readonly frames?: bigint;
}
export interface WfdbFilesOptions extends WfdbFileInput, WfdbLimits {
  /** Optional FLAC508/516/524 backend. Explicit absolute Python executable with preinstalled soundfile+NumPy/libsndfile;never installed or launched until a FLAC group is opened. Owned persistent process,16-handle LRU,binary range replies. */
  readonly flac?: {
    readonly pythonPath: string;
    /** Native metadata preflight default1MiB,maximum16MiB and4096 blocks. */ readonly maxMetadataBytes?: number;
  };
  /** Explicit annotator→absolute file map. Each has its own ordered native cursor. */ readonly annotations?: Readonly<
    Record<
      string,
      | string
      | {
          readonly path: string;
          readonly format: "wfdb" | WfdbAhaFormat;
          readonly clockId?: string;
          readonly sampleRateHz?: number;
        }
    >
  >;
}
export interface WfdbNodeRecording extends WfdbRecording {
  readonly manifest: WfdbManifest & { readonly annotators: readonly string[] };
  /** One authoritative HealthEventBatch for every source encoding. data.events has common clocks/codes;raw retains all native records and checked EOF. No label/clock conversion. Clock scope defaults to wfdb:<record>:<annotator>,or use the explicit binding clockId. One pending operation across signals/checksums/annotations. */
  readAnnotations(request: {
    readonly annotator: string;
    readonly limit?: number;
    readonly signal?: AbortSignal;
  }): Promise<HealthEventBatch<WfdbNativeAnnotationRecord>>;
}
/** One owned worker;16-handle LRU,demand-driven file ranges and transferred samples. Termination releases worker file descriptors. Uncompressed reads need no Python/SDK/backend;FLAC explicitly selects a host-installed runtime. */
export declare function openWfdbFiles(
  options: WfdbFilesOptions,
): Promise<WfdbNodeRecording>;
export declare function wfdbDevice(options?: {
  readonly batchFrames?: number;
}): ReturnType<typeof definition<WfdbFilesOptions, WfdbNodeRecording>>;

export interface WfdbAnnotationFileExportOptions {
  /** Explicit absolute destination. Existing files are never replaced;parent directory must already exist. */ readonly path: string;
  /** Completed bytes from encodeWfdbAnnotations,encodeWfdbAhaAnnotations or copyWfdbAnnotations. A factory receives a sink-owned signal for cooperative source/codec cancellation,including deadlines. Generic host byte streams are accepted;the sink does not claim to validate their format. */
  readonly chunks:
    | Iterable<Uint8Array>
    | AsyncIterable<Uint8Array>
    | ((
        signal: AbortSignal,
      ) => Iterable<Uint8Array> | AsyncIterable<Uint8Array>);
  /** Default32GiB,hard maximum1TiB. */ readonly maxFileBytes?: number;
  /** Default1MiB,hard maximum16MiB per source chunk. */ readonly maxChunkBytes?: number;
  /** Whole-export active deadline,default30s,maximum120s. No idle background task. */ readonly timeoutMs?: number;
  /** Flush staging contents before publishing;defaulttrue. No filesystem/directory crash-durability claim. */ readonly flush?: boolean;
  readonly signal?: AbortSignal;
}
export type WfdbAnnotationFileExport = {
  readonly path: string;
  readonly bytesWritten: bigint;
  /** Successful source exhaustion and atomic publication;not independent clinical/format validation. */ readonly complete: true;
} & (
  | { readonly cleanup: "complete"; readonly temporaryPath?: never }
  | { readonly cleanup: "temporary-retained"; readonly temporaryPath: string }
);
/** Consumer-driven asynchronous file sink. Stages in the explicit destination directory and atomically hard-links only on completion. Filesystems lacking hard links fail explicitly. Abort/deadline fences late iterator output;commit success wins cancellation that arrives during publication. No overwrite,fallback copy,automatic folders or backend download. */
export declare function writeWfdbAnnotationsFile(
  options: WfdbAnnotationFileExportOptions,
): Promise<WfdbAnnotationFileExport>;
