import type { SourceIdentity } from "../../core/index.js";
import { type ViatomFrame } from "./types.js";
/** Structural session contract shared by protocol-specific A5 transfer facades. */
interface ViatomFileSession<R> {
    readonly closed: boolean;
    exchange(command: number, body?: Uint8Array): Promise<R>;
    operation<T>(fn: () => Promise<T>, signal?: AbortSignal): Promise<T>;
    bounded<T>(fn: () => Promise<T>): Promise<T>;
    fail(error?: unknown): void;
}
export interface ViatomA5FileChunk<F extends string, R = ViatomFrame> {
    readonly source: SourceIdentity;
    readonly family: F;
    readonly name: string;
    readonly offset: number;
    readonly total: number;
    readonly block: number;
    readonly done: boolean;
    readonly raw: R;
}
export interface ViatomA5FileOptions<F extends string, R = ViatomFrame> {
    /** Default4MiB,hard64MiB;checked before the single file allocation. */ readonly maxBytes?: number;
    /** Default8192,hard65536 data chunks. */ readonly maxChunks?: number;
    /** Default120s,hard3600s,total transfer including awaited observers. */ readonly timeoutMs?: number;
    readonly signal?: AbortSignal;
    /** Awaited after copying the chunk;no history retained by default. */ readonly onChunk?: (chunk: ViatomA5FileChunk<F, R>) => void | Promise<void>;
}
export interface ViatomA5FileDownload<F extends string, R = ViatomFrame> {
    readonly source: SourceIdentity;
    readonly family: F;
    readonly name: string;
    readonly bytes: Uint8Array;
    readonly declaredBytes: number;
    readonly chunks: number;
    readonly start: R;
    readonly end: R;
    readonly complete: true;
}
/** Canonical bounded start/absolute-byte-offset/read/end A5 download. Default F2/F3/F4; reviewed family facades may supply their exact command triplet and name body.
 * Native session owns command/reply/close policy;family facade owns file bodies and exact size-reply requirements.
 */
export declare function createViatomFileTransfer<F extends string, R extends {
    readonly payload: Uint8Array;
} = ViatomFrame, Selection = string>(session: ViatomFileSession<R>, source: SourceIdentity, family: F, policy?: {
    readonly sizeReplyBytes?: 4;
    readonly exchange?: ViatomFileSession<R>["exchange"];
    readonly commands?: readonly [number, number, number];
    readonly encodeName?: (name: Selection) => Uint8Array;
    /** Optional source-owned lossless selector (e.g. raw directory entry); download/progress still carry a display name. */
    readonly displayName?: (name: Selection) => string;
}): {
    fileReadClosed: () => boolean | null;
    readFile(selection: Selection, options?: ViatomA5FileOptions<F, R>): Promise<ViatomA5FileDownload<F, R>>;
};
export {};
