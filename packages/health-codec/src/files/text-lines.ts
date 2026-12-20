import { binaryFile, type BinaryFileSource } from "./binary.js";
export type TextFileInput = Uint8Array | Blob | BinaryFileSource;
export type TextFileErrorCode =
  | "input"
  | "format"
  | "capacity"
  | "closed"
  | "aborted"
  | "deadline"
  | "transport"
  | "busy";
export interface TextFileOptions {
  readonly signal?: AbortSignal;
  readonly maxBytes?: number;
  readonly maxLineBytes?: number;
  readonly chunkBytes?: number;
  readonly timeoutMs?: number;
}
/** Shared internal bounded UTF8 line reader. External custom-source handles remain host-owned. No idle timers or per-sample workers. */
export function textFileLines<E extends Error & { readonly code: string }>(
  input: TextFileInput,
  options: TextFileOptions,
  ErrorType: { new (code: TextFileErrorCode, line?: number): E },
) {
  const o = { ...options },
    bound = (n: number, min: number, max: number) => {
      if (!Number.isSafeInteger(n) || n < min || n > max)
        throw new ErrorType("input");
      return n;
    },
    maxBytes = bound(o.maxBytes ?? 256 * 1024 ** 2, 1, 8 * 1024 ** 3),
    maxLine = bound(o.maxLineBytes ?? 65536, 32, 1048576),
    chunk = bound(o.chunkBytes ?? 65536, 1, 1048576),
    timeout = bound(o.timeoutMs ?? 15000, 1, 300000);
  if (!input || typeof input !== "object") throw new ErrorType("input");
  const size = input instanceof Uint8Array ? input.byteLength : input.size;
  if (!Number.isSafeInteger(size) || size < 1 || size > maxBytes)
    throw new ErrorType("capacity");
  const file: BinaryFileSource =
    input instanceof Uint8Array ||
    (typeof Blob !== "undefined" && input instanceof Blob)
      ? binaryFile(input as Uint8Array | Blob)
      : (input as BinaryFileSource);
  if (typeof file.read !== "function") throw new ErrorType("input");
  const life = new AbortController(),
    decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let closed = false,
    position = 0,
    buffer = new Uint8Array(0),
    at = 0,
    pieces: Uint8Array[] = [],
    pieceBytes = 0,
    line = 0,
    terminal: E | undefined;
  const check = () => {
    if (closed || o.signal?.aborted)
      throw (
        terminal ??
        new ErrorType(o.signal?.aborted ? "aborted" : "closed", line)
      );
  };
  const close = async () => {
    closed = true;
    life.abort();
    o.signal?.removeEventListener("abort", aborted);
    buffer = new Uint8Array(0);
    pieces = [];
    return { forced: false as const, hostSourceClosed: false as const };
  };
  const aborted = () => {
    terminal = new ErrorType("aborted", line);
    void close();
  };
  if (o.signal?.aborted) {
    void close();
    throw new ErrorType("aborted");
  }
  o.signal?.addEventListener("abort", aborted, { once: true });
  async function range(n: number) {
    check();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const bytes = await new Promise<Uint8Array>((resolve, reject) => {
      let settled = false;
      const finish = (e: unknown, b?: Uint8Array) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        life.signal.removeEventListener("abort", stop);
        e ? reject(e) : resolve(b!);
      };
      const stop = () => finish(terminal ?? new ErrorType("closed", line));
      life.signal.addEventListener("abort", stop, { once: true });
      timer = setTimeout(() => {
        terminal = new ErrorType("deadline", line);
        finish(terminal);
        void close();
      }, timeout);
      Promise.resolve()
        .then(() => {
          check();
          return file.read(position, n, life.signal);
        })
        .then(
          (b) => finish(undefined, b),
          () => finish(new ErrorType("transport", line)),
        );
    });
    check();
    if (
      !(bytes instanceof Uint8Array) ||
      bytes.length !== n ||
      (typeof SharedArrayBuffer !== "undefined" &&
        bytes.buffer instanceof SharedArrayBuffer)
    )
      throw new ErrorType("format", line);
    position += n;
    return new Uint8Array(bytes);
  }
  async function nextLine(): Promise<string | undefined> {
    while (true) {
      check();
      if (at === buffer.length) {
        if (position === size) {
          if (!pieceBytes) return;
          return finish();
        }
        buffer = await range(Math.min(chunk, size - position));
        at = 0;
      }
      let end = buffer.indexOf(10, at);
      if (end < 0) end = buffer.length;
      const part = buffer.subarray(at, end);
      pieceBytes += part.length;
      if (pieceBytes > maxLine) throw new ErrorType("capacity", line + 1);
      if (part.length) pieces.push(part);
      at = end;
      if (end < buffer.length) {
        at++;
        return finish();
      }
    }
  }
  function finish() {
    // A line contained in one owned chunk needs no intermediate byte copy.
    const bytes = pieces.length === 1 ? pieces[0] : new Uint8Array(pieceBytes);
    if (pieces.length > 1) {
      let p = 0;
      for (const part of pieces) {
        bytes.set(part, p);
        p += part.length;
      }
    }
    pieces = [];
    pieceBytes = 0;
    line++;
    let text: string;
    try {
      text = decoder.decode(bytes);
    } catch {
      throw new ErrorType("format", line);
    }
    if (line === 1 && text.startsWith("\uFEFF")) text = text.slice(1);
    if (text.endsWith("\r")) text = text.slice(0, -1);
    if (text.includes("\r") || text.includes("\0"))
      throw new ErrorType("format", line);
    return text;
  }

  let busy = false;
  return Object.freeze({
    get closed() {
      return closed;
    },
    get line() {
      return line;
    },
    check,
    close,
    async next(): Promise<string | undefined> {
      check();
      if (busy) throw new ErrorType("busy", line);
      busy = true;
      try {
        return await nextLine();
      } catch (e) {
        await close();
        throw e instanceof ErrorType ? e : new ErrorType("format", line);
      } finally {
        busy = false;
      }
    },
  });
}
