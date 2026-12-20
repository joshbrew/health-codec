import { type BinaryFileSource } from "./binary.js";
export type TextFileInput = Uint8Array | Blob | BinaryFileSource;
export type TextFileErrorCode = "input" | "format" | "capacity" | "closed" | "aborted" | "deadline" | "transport" | "busy";
export interface TextFileOptions {
    readonly signal?: AbortSignal;
    readonly maxBytes?: number;
    readonly maxLineBytes?: number;
    readonly chunkBytes?: number;
    readonly timeoutMs?: number;
}
/** Shared internal bounded UTF8 line reader. External custom-source handles remain host-owned. No idle timers or per-sample workers. */
export declare function textFileLines<E extends Error & {
    readonly code: string;
}>(input: TextFileInput, options: TextFileOptions, ErrorType: {
    new (code: TextFileErrorCode, line?: number): E;
}): Readonly<{
    readonly closed: boolean;
    readonly line: number;
    check: () => void;
    close: () => Promise<{
        forced: false;
        hostSourceClosed: false;
    }>;
    next(): Promise<string | undefined>;
}>;
