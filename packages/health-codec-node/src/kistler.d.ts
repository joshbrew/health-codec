import type {
  KistlerDatOptions,
  KistlerDatFile,
  KistlerDatMapping,
} from "health-codec/files/kistler";
import { kistlerDatDevice as define } from "health-codec/files/kistler";
export interface KistlerFileOptions extends KistlerDatOptions {
  /** Absolute host-authorized regular file,opened readonly in one worker. */
  readonly path: string;
  /** Whole worker operation deadline;default30000ms,range1..300000ms. */
  readonly requestTimeoutMs?: number;
}
export interface KistlerFileConnection extends Omit<KistlerDatFile, "close"> {
  /** Local snapshot;no worker request or polling. Counts batch requests,including explicit EOF reads. */
  stats(): Readonly<{
    readRequests: number;
    pending: 0 | 1;
    maxPending: 1;
    workerThreadId: number;
    workerExited: boolean;
  }>;
  /** Waits for actual worker exit. fileClosed means readonly FD close was acknowledged;
   * forced termination does not claim an explicit FD-close acknowledgment. */
  close(): Promise<{
    readonly forced: boolean;
    readonly workerExited: true;
    readonly fileClosed: boolean;
  }>;
}
/** Explicit opener only;no vendor SDK,.NET runtime or native download. Header
 * crosses once;owned batch arrays transfer without another matrix clone. */
export function openKistlerDatFile(
  options: KistlerFileOptions,
): Promise<KistlerFileConnection>;
/** Inert host-fixed setup. start({}) is the entire runtime workflow;full concrete
 * read/metadata/stats/close hints remain on canonical .api.connection(). */
export function kistlerDatDevice<const M extends KistlerDatMapping>(
  mapping: M,
  options: Omit<KistlerFileOptions, "signal">,
): ReturnType<typeof define<M, Record<string, never>, KistlerFileConnection>>;
