import type { SourceIdentity } from "../../core/index.js";
import { ViatomError, type ViatomFrame } from "./types.js";
import { viatomBound } from "./codec.js";
import { encodeViatomFileName } from "./files.js";
const fileOptionKeys = new Set<PropertyKey>([
  "maxBytes",
  "maxChunks",
  "timeoutMs",
  "signal",
  "onChunk",
]);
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
  /** Awaited after copying the chunk;no history retained by default. */ readonly onChunk?: (
    chunk: ViatomA5FileChunk<F, R>,
  ) => void | Promise<void>;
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
export function createViatomFileTransfer<
  F extends string,
  R extends { readonly payload: Uint8Array } = ViatomFrame,
  Selection = string,
>(
  session: ViatomFileSession<R>,
  source: SourceIdentity,
  family: F,
  policy: {
    readonly sizeReplyBytes?: 4;
    readonly exchange?: ViatomFileSession<R>["exchange"];
    readonly commands?: readonly [number, number, number];
    readonly encodeName?: (name: Selection) => Uint8Array;
    /** Optional source-owned lossless selector (e.g. raw directory entry); download/progress still carry a display name. */
    readonly displayName?: (name: Selection) => string;
  } = {},
) {
  const exchange = policy.exchange ?? session.exchange,
    [startCommand, dataCommand, endCommand] = policy.commands ?? [
      242, 243, 244,
    ];
  let state: "none" | "possibly-open" | "closed" = "none";
  return {
    fileReadClosed: () => (state === "none" ? null : state === "closed"),
    async readFile(
      selection: Selection,
      options: ViatomA5FileOptions<F, R> = {},
    ): Promise<ViatomA5FileDownload<F, R>> {
      if (
        !options ||
        typeof options !== "object" ||
        Array.isArray(options) ||
        Reflect.ownKeys(options).some((k) => !fileOptionKeys.has(k))
      )
        throw new ViatomError("input");
      const name = policy.displayName
        ? policy.displayName(selection)
        : (selection as string);
      if (typeof name !== "string" || !name) throw new ViatomError("input");
      const body = policy.encodeName
          ? policy.encodeName(selection)
          : encodeViatomFileName("oxy2", selection as string),
        max = viatomBound(options.maxBytes ?? 4194304, 1, 67108864),
        maxChunks = viatomBound(options.maxChunks ?? 8192, 1, 65536),
        duration = viatomBound(options.timeoutMs ?? 120000, 1, 3600000),
        signal = options.signal,
        onChunk = options.onChunk;
      if (onChunk !== undefined && typeof onChunk !== "function")
        throw new ViatomError("input");
      if (signal?.aborted) throw new ViatomError("aborted");
      return session.operation(async () => {
        const timer = setTimeout(
          () => session.fail(new ViatomError("deadline")),
          duration,
        );
        let end: R | undefined,
          attempted = false;
        try {
          attempted = true;
          state = "possibly-open";
          const start = await exchange(startCommand, body);
          if (
            policy.sizeReplyBytes
              ? start.payload.length !== policy.sizeReplyBytes
              : start.payload.length < 4
          )
            throw new ViatomError("format");
          const size = new DataView(
            start.payload.buffer,
            start.payload.byteOffset,
            start.payload.byteLength,
          ).getUint32(0, true);
          if (!size) throw new ViatomError("format");
          if (size > max) throw new ViatomError("capacity");
          const bytes = new Uint8Array(size);
          let offset = 0,
            chunks = 0;
          while (offset < size) {
            if (chunks >= maxChunks) throw new ViatomError("capacity");
            const position = new Uint8Array(4);
            new DataView(position.buffer).setUint32(0, offset, true);
            const frame = await exchange(dataCommand, position),
              n = frame.payload.length;
            if (!n || n > size - offset) throw new ViatomError("format");
            bytes.set(frame.payload, offset);
            if (onChunk)
              await session.bounded(async () => {
                await onChunk({
                  source,
                  family,
                  name,
                  offset,
                  total: size,
                  block: chunks,
                  done: offset + n === size,
                  raw: frame,
                });
              });
            offset += n;
            chunks++;
          }
          end = await exchange(endCommand);
          state = "closed";
          return {
            source,
            family,
            name,
            bytes,
            declaredBytes: size,
            chunks,
            start,
            end,
            complete: true,
          };
        } finally {
          try {
            if (attempted && !end && !session.closed) {
              await exchange(endCommand);
              state = "closed";
            }
          } finally {
            clearTimeout(timer);
          }
        }
      }, signal);
    },
  };
}
