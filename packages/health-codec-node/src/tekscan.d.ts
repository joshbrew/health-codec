import type {
  TekscanMovieOptions,
  TekscanMovieConnection,
  TekscanMovieMapping,
} from "health-codec/files/tekscan";
import { tekscanMovieDevice as define } from "health-codec/files/tekscan";
export interface TekscanFileOptions extends TekscanMovieOptions {
  /** Absolute host-authorized regular file, opened readonly inside one worker. */
  readonly path: string;
  /** Whole worker-operation deadline; default30000, range1..300000ms. */
  readonly requestTimeoutMs?: number;
  /** Close acknowledgment/exit budget; default2000, range1..30000ms. */
  readonly closeTimeoutMs?: number;
}
export interface TekscanFileConnection extends Omit<
  TekscanMovieConnection,
  "close"
> {
  /** Snapshot counters, no worker request or background timer. */
  stats(): Readonly<{
    frameReadRequests: number;
    pending: 0 | 1;
    maxPending: 1;
    workerThreadId: number;
    workerExited: boolean;
  }>;
  /** Acknowledged file/parser close plus worker exit, or explicit forced termination. */
  close(): Promise<{ readonly forced: boolean; readonly workerExited: true }>;
}
/** Lazy dependency-free readonly file worker. Original strings,BigInts,nonfinites,
 * metadata and row-major cells survive structured clone; no .NET/vendor SDK loads. */
export declare function openTekscanMovieFile(
  options: TekscanFileOptions,
): Promise<TekscanFileConnection>;
/** Inert registration with host-fixed absolute path/source/native pins/bounds.
 * Empty start({});profile reads do not advance frames. Full concrete native
 * read/metadata/stats/close hints remain on canonical .api.connection(). */
export declare function tekscanMovieDevice<const M extends TekscanMovieMapping>(
  mapping: M,
  options: Omit<TekscanFileOptions, "signal">,
): ReturnType<typeof define<M, Record<string, never>, TekscanFileConnection>>;
