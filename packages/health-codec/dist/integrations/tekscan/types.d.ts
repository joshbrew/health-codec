import type { SourceIdentity } from "../../core/index.js";
import type { TextFileInput, TextFileOptions, TextFileErrorCode } from "../../files/text-lines.js";
/** Diagnostics contain a code/line only, never participant data, paths or file text. */
export declare class TekscanError extends Error {
    readonly code: TextFileErrorCode;
    readonly line: number;
    constructor(code: TextFileErrorCode, line?: number);
}
/** Exact independently authorized native declarations, not filename-based identity. */
export interface TekscanExpected {
    readonly version: string;
    readonly hardware: string;
    readonly sensorType: string;
}
export interface TekscanMovieOptions extends TextFileOptions {
    readonly source: SourceIdentity;
    readonly expected: TekscanExpected;
    /** Per-frame rows*columns; default262144, hard limit1048576. */
    readonly maxCells?: number;
    /** Declared frame range; default1000000, hard limit10000000. No frame history is retained. */
    readonly maxFrames?: number;
    /** Normalized UTF8 header content plus separators; default65536 bytes, hard limit1048576. */
    readonly maxHeaderBytes?: number;
    /** Normalized frame content; default8388608 bytes, hard limit33554432. */
    readonly maxFrameBytes?: number;
    /** Per matrix token before interpretation; default64, hard limit4096 code units. */
    readonly maxTokenCodeUnits?: number;
}
export type TekscanMovieInput = TextFileInput;
export interface TekscanMovieHeader {
    readonly format: "tekscan-movie-ascii";
    readonly version: string;
    readonly hardware: string;
    readonly sensorType: string;
    readonly rows: number;
    readonly columns: number;
    /** Literal native unit, including raw/PSI/KPa. No implicit conversion/calibration. */
    readonly unit: string;
    readonly startFrame: number;
    readonly endFrame: number;
    /** Native declaration only; it never manufactures per-frame timestamps. */
    readonly secondsPerFrame: number;
    /** Original header order, unknown/duplicate metadata and comments are preserved.
     * Line terminators and an optional initial UTF8 BOM are excluded. */
    readonly rawLines: readonly string[];
    readonly fields: readonly {
        readonly key: string;
        readonly value: string;
    }[];
}
/** Finite numeric literals become Numbers; plain integers outside the safe Number
 * range become BigInts. B/empty/unknown tokens remain literal strings. Explicit
 * NaN/Infinity stay nonfinite. Original numeric spelling stays in rawRows. */
export type TekscanCell = number | bigint | string;
export interface TekscanMovieFrame {
    readonly number: number;
    readonly rawHeader: string;
    /** Lexical comma-separated fields after Frame N; not decoded CSV strings or UTC. */
    readonly headerFields: readonly string[];
    /** Present only when the native second field contains an elapsed-seconds value.
     * Wall-clock text, Raw Sum and other fields remain unmodified header fields. */
    readonly elapsedSeconds?: number;
    readonly shape: readonly [number, number];
    /** Row-major, unrotated, uncropped cells. B and blank cells are never numeric zero. */
    readonly cells: readonly TekscanCell[];
    readonly rawRows: readonly string[];
}
export interface TekscanMovieReading {
    readonly source: Readonly<SourceIdentity>;
    readonly header: TekscanMovieHeader;
    readonly frame: TekscanMovieFrame;
    /** True only after the declared last frame, @@ terminator and bounded EOF check. */
    readonly done: boolean;
}
export interface TekscanMovieConnection {
    readonly source: Readonly<SourceIdentity>;
    readonly closed: boolean;
    metadata(): TekscanMovieHeader;
    /** One exclusive demand read. null is finite EOF, not a request to poll forever. */
    read(): Promise<TekscanMovieReading | null>;
    /** Closes owned parsing state. A caller-supplied random-access source stays host-owned. */
    close(): Promise<{
        readonly forced: false;
        readonly hostSourceClosed: false;
    }>;
}
