import { CsvImportError } from "../../files/csv.js";
import {
  HealthImportError,
  importInteger,
  type BinaryFileSource,
} from "../../files/binary.js";
import {
  UnisensError,
  type UnisensSource,
  type UnisensOptions,
  type UnisensHeader,
  type UnisensRecording,
  type UnisensBlock,
  type UnisensInput,
} from "./types.js";
import { readUnisensHeader, unisensFile, unisensFilename } from "./metadata.js";
import { readUnisensEntry, unisensLimits } from "./entry.js";
const owners = new WeakSet<UnisensSource>();
export const unisensFailure = (e: unknown) =>
  e instanceof UnisensError
    ? e
    : e instanceof HealthImportError || e instanceof CsvImportError
      ? new UnisensError(e.code === "worker" ? "transport" : e.code)
      : new UnisensError("transport");
function freeze(value: unknown): void {
  if (value && typeof value === "object" && !ArrayBuffer.isView(value)) {
    for (const v of Object.values(value)) freeze(v);
    Object.freeze(value);
  }
}
/** Explicit browser inputs;Uint8Array files snapshot on first access,Blob inputs remain lazy immutable ranges. No file picker/network call. */
export function unisensFiles(
  header: UnisensInput,
  files: Readonly<Record<string, UnisensInput>>,
): UnisensSource {
  const pinned = { ...files };
  let closed = false;
  return {
    header,
    get closed() {
      return closed;
    },
    openEntry(id) {
      if (closed) throw new UnisensError("closed");
      if (!Object.hasOwn(pinned, id)) throw new UnisensError("input");
      return pinned[id];
    },
    close() {
      closed = true;
    },
  };
}
/** Immediate owned recording with cancellable readiness. Custom file sources must honor exact owned ranges;no resources are opened on module import. */
export function createUnisens(
  source:
    | UnisensSource
    | ((signal: AbortSignal) => UnisensSource | Promise<UnisensSource>),
  input: UnisensOptions = {},
): UnisensRecording {
  if (!source || !["object", "function"].includes(typeof source))
    throw new UnisensError("input");
  const options = { ...input },
    limits = unisensLimits(options),
    timeout = importInteger(options.timeoutMs ?? 30000, 1, 300000),
    closeTimeout = importInteger(options.closeTimeoutMs ?? 2000, 1, 30000),
    maxConcurrent = importInteger(options.maxConcurrentReads ?? 8, 1, 64);
  if (
    (options.physical !== undefined && typeof options.physical !== "boolean") ||
    (options.eventTextEncoding !== undefined &&
      !["utf-8", "latin1"].includes(options.eventTextEncoding))
  )
    throw new UnisensError("input");
  const life = new AbortController(),
    pending = new Set<Promise<unknown>>(),
    files = new Map<string, Promise<BinaryFileSource>>(),
    active = new Map<string, AsyncGenerator<UnisensBlock>>();
  let closed = false,
    header: UnisensHeader | undefined,
    closing: Promise<{ forced: boolean }> | undefined,
    failure: UnisensError | undefined;
  let ownedSource: UnisensSource | undefined,
    openEntry: UnisensSource["openEntry"],
    sourceClose: UnisensSource["close"];
  const track = <T>(p: Promise<T>) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {});
    return p;
  };
  const check = () => {
    if (closed || life.signal.aborted)
      throw failure ?? new UnisensError("closed");
  };
  function close(error?: UnisensError): Promise<{ forced: boolean }> {
    if (closing) return closing;
    if (error) failure ??= error;
    closed = true;
    options.signal?.removeEventListener("abort", aborted);
    life.abort();
    const cleanup = Promise.resolve().then(async () => {
      await Promise.allSettled([...pending]);
      await Promise.allSettled(
        [...active.values()].map((i) => i.return(undefined)),
      );
      let forced = false;
      try {
        const r = await sourceClose?.();
        if (r && typeof r === "object" && "forced" in r && r.forced === true)
          forced = true;
        if (ownedSource?.closed === false) forced = true;
      } catch {
        forced = true;
      }
      if (!forced) ownedSource && owners.delete(ownedSource);
      return { forced };
    });
    closing = new Promise((resolve) => {
      const t = setTimeout(() => resolve({ forced: true }), closeTimeout);
      void cleanup.then(
        (r) => {
          clearTimeout(t);
          resolve(r);
        },
        () => {
          clearTimeout(t);
          resolve({ forced: true });
        },
      );
    });
    return closing;
  }
  async function operation<T>(work: () => Promise<T>): Promise<T> {
    check();
    if (pending.size >= maxConcurrent) throw new UnisensError("busy");
    let timer: ReturnType<typeof setTimeout> | undefined,
      abort: () => void = () => {};
    const stop = new Promise<never>((_, reject) => {
      abort = () => reject(failure ?? new UnisensError("closed"));
      life.signal.addEventListener("abort", abort, { once: true });
      timer = setTimeout(() => {
        const error = new UnisensError("deadline");
        void close(error);
        reject(error);
      }, timeout);
    });
    const task = track(
      Promise.resolve().then(() => {
        check();
        return work();
      }),
    );
    try {
      const r = await Promise.race([task, stop]);
      check();
      return r;
    } catch (e) {
      const clean = unisensFailure(e);
      if (!["input", "busy", "unsupported"].includes(clean.code))
        void close(clean);
      throw clean;
    } finally {
      if (timer) clearTimeout(timer);
      life.signal.removeEventListener("abort", abort);
    }
  }
  const aborted = () => {
    void close(new UnisensError("aborted"));
  };
  options.signal?.addEventListener("abort", aborted, { once: true });
  const ready = operation(async () => {
    const opened = await (typeof source === "function"
      ? source(life.signal)
      : source);
    if (!opened || typeof opened.openEntry !== "function" || opened.closed)
      throw new UnisensError("input");
    if (owners.has(opened)) throw new UnisensError("ownership");
    owners.add(opened);
    ownedSource = opened;
    openEntry = opened.openEntry.bind(opened);
    sourceClose = opened.close?.bind(opened);
    check();
    header = await readUnisensHeader(opened.header, {
      ...options,
      signal: life.signal,
    });
    for (const e of header.entries) freeze(e);
  });
  void ready.catch((e) => {
    void close(unisensFailure(e));
  });
  if (options.signal?.aborted) aborted();
  async function file(id: string) {
    await ready;
    check();
    unisensFilename(id);
    if (!header!.entries.some((e) => e.id === id))
      throw new UnisensError("input");
    let p = files.get(id);
    if (!p) {
      p = Promise.resolve().then(async () => {
        check();
        const input = await openEntry(id, life.signal);
        check();
        const value = unisensFile(input);
        importInteger(value.size, 0, limits.file);
        if (typeof value.read !== "function") throw new UnisensError("input");
        const size = value.size;
        return {
          size,
          async read(offset: number, length: number, signal?: AbortSignal) {
            check();
            if (value.size !== size) throw new UnisensError("format");
            const bytes = await value.read(offset, length, signal);
            check();
            return bytes;
          },
        };
      });
      files.set(id, p);
    }
    return p;
  }
  return {
    ready,
    get closed() {
      return closed;
    },
    metadata() {
      check();
      if (!header) throw new UnisensError("busy");
      return structuredClone(header);
    },
    blocks(id, range = {}) {
      const pinned = { ...range };
      let iterator: AsyncGenerator<UnisensBlock> | undefined;
      let generator!: AsyncGenerator<UnisensBlock>;
      generator = (async function* () {
        check();
        unisensFilename(id);
        if (active.has(id)) throw new UnisensError("busy");
        active.set(id, generator);
        try {
          const source = await operation(() => file(id));
          const entry = header!.entries.find((e) => e.id === id)!;
          iterator = readUnisensEntry(
            source,
            entry,
            { ...options, signal: life.signal },
            pinned,
          );
          for (;;) {
            const next = await operation(() => iterator!.next());
            if (next.done) break;
            yield next.value;
            if (next.value.done) break;
          }
        } finally {
          await iterator?.return(undefined);
          if (active.get(id) === generator) active.delete(id);
        }
      })();
      let reading = false;
      const wrapped: AsyncGenerator<UnisensBlock> = {
        async next(...args: [] | [unknown]) {
          if (reading) throw new UnisensError("busy");
          reading = true;
          try {
            return await generator.next(...args);
          } finally {
            reading = false;
          }
        },
        return: (value) => generator.return(value),
        throw: (error) => generator.throw(error),
        [Symbol.asyncIterator]() {
          return this;
        },
      };
      return wrapped;
    },
    readRaw(id, offset, length) {
      importInteger(offset, 0, Number.MAX_SAFE_INTEGER);
      importInteger(length, 0, limits.bytes);
      return operation(async () => {
        const source = await file(id);
        if (offset + length > source.size) throw new UnisensError("truncated");
        const bytes = await source.read(offset, length, life.signal);
        if (
          !(bytes instanceof Uint8Array) ||
          bytes.length !== length ||
          (typeof SharedArrayBuffer !== "undefined" &&
            bytes.buffer instanceof SharedArrayBuffer)
        )
          throw new UnisensError("truncated");
        return new Uint8Array(bytes);
      });
    },
    close: () => close(),
  };
}
export async function openUnisens(
  source: UnisensSource,
  options: UnisensOptions = {},
): Promise<UnisensRecording> {
  const recording = createUnisens(source, options);
  try {
    await recording.ready;
    return recording;
  } catch (e) {
    await recording.close();
    throw e;
  }
}
