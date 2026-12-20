import { open, link, unlink, lstat } from "node:fs/promises";
import { isAbsolute, dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { WfdbError } from "health-codec/files/wfdb";

/** Publish only a completed byte stream to a new exact path. Same-directory exclusive staging plus hard-link commit never replaces an existing destination. No native runtime,hidden path discovery or automatic directories. */
export async function writeWfdbAnnotationsFile(options) {
  if (!options || typeof options !== "object" || Array.isArray(options))
    throw new WfdbError("input");
  const { path, chunks, signal } = options;
  if (
    typeof path !== "string" ||
    !isAbsolute(path) ||
    path.length > 4096 ||
    path.includes("\0") ||
    !chunks ||
    (typeof chunks !== "function" &&
      typeof chunks[Symbol.asyncIterator] !== "function" &&
      typeof chunks[Symbol.iterator] !== "function")
  )
    throw new WfdbError("input");
  const maxFile = options.maxFileBytes ?? 34359738368,
    maxChunk = options.maxChunkBytes ?? 1048576,
    timeout = options.timeoutMs ?? 30000;
  if (
    !Number.isSafeInteger(maxFile) ||
    maxFile < 1 ||
    maxFile > 1099511627776 ||
    !Number.isSafeInteger(maxChunk) ||
    maxChunk < 1 ||
    maxChunk > 16777216 ||
    !Number.isSafeInteger(timeout) ||
    timeout < 1 ||
    timeout > 120000 ||
    (options.flush !== undefined && typeof options.flush !== "boolean")
  )
    throw new WfdbError("input");
  if (signal?.aborted) throw new WfdbError("aborted");
  const temporary = join(
    dirname(path),
    `.health-codec-wfdb-${randomUUID()}.partial`,
  );
  let handle,
    iterator,
    count = 0n,
    stopCode,
    rejectStop,
    committed = false,
    created = false,
    cleanup = true;
  const producerAbort = new AbortController();
  const stopped = new Promise((_, reject) => {
    rejectStop = reject;
  });
  // Mark handled before any asynchronous initialization;all active operations race this same stop signal.
  void stopped.catch(() => {});
  const stop = (code) => {
    if (!stopCode) {
      stopCode = code;
      rejectStop(new WfdbError(code));
      producerAbort.abort();
    }
  };
  const abort = () => stop("aborted"),
    deadline = performance.now() + timeout;
  const timer = setTimeout(() => stop("timeout"), timeout);
  signal?.addEventListener("abort", abort, { once: true });
  const check = () => {
    if (signal?.aborted) stop("aborted");
    if (performance.now() >= deadline) stop("timeout");
    if (stopCode) throw new WfdbError(stopCode);
  };
  const active = async (operation) => {
    check();
    const value = await Promise.race([
      stopped,
      Promise.resolve().then(() => {
        check();
        return operation();
      }),
    ]);
    check();
    return value;
  };
  try {
    try {
      await lstat(path);
      throw new WfdbError("exists");
    } catch (e) {
      if (e?.code !== "ENOENT") throw e;
    }
    check();
    // Opening is awaited so even a cancellation during open cannot orphan a late-created staging file.
    handle = await open(temporary, "wx", 0o600);
    created = true;
    check();
    const stream =
      typeof chunks === "function" ? chunks(producerAbort.signal) : chunks;
    if (
      !stream ||
      (typeof stream[Symbol.asyncIterator] !== "function" &&
        typeof stream[Symbol.iterator] !== "function")
    )
      throw new WfdbError("input");
    iterator =
      typeof stream[Symbol.asyncIterator] === "function"
        ? stream[Symbol.asyncIterator]()
        : stream[Symbol.iterator]();
    if (!iterator || typeof iterator.next !== "function")
      throw new WfdbError("input");
    while (true) {
      const next = await active(async () => {
        try {
          return await iterator.next();
        } catch (e) {
          throw e instanceof WfdbError ? e : new WfdbError("io");
        }
      });
      if (!next || typeof next !== "object") throw new WfdbError("input");
      if (next.done) break;
      const b = next.value;
      if (
        !(b instanceof Uint8Array) ||
        (typeof SharedArrayBuffer !== "undefined" &&
          b.buffer instanceof SharedArrayBuffer)
      )
        throw new WfdbError("input");
      if (b.length > maxChunk || count + BigInt(b.length) > BigInt(maxFile))
        throw new WfdbError("bounds");
      // Snapshot before awaiting writes so a producer cannot reuse/mutate an in-flight buffer.
      const owned = Uint8Array.from(b);
      let at = 0;
      while (at < owned.length) {
        const out = await active(() =>
          handle.write(owned, at, owned.length - at),
        );
        if (!out.bytesWritten) throw new WfdbError("io");
        at += out.bytesWritten;
      }
      count += BigInt(owned.length);
    }
    check();
    if (options.flush !== false) await active(() => handle.sync());
    await handle.close();
    handle = undefined;
    check();
    // Never race commit:if cancellation occurs during this atomic operation,we must report its actual outcome.
    await link(temporary, path);
    committed = true;
  } catch (e) {
    if (e instanceof WfdbError) throw e;
    if (e?.code === "EEXIST") throw new WfdbError("exists");
    if (["ENOTSUP", "EOPNOTSUPP", "EXDEV"].includes(e?.code))
      throw new WfdbError("unsupported");
    throw new WfdbError("io");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
    producerAbort.abort();
    if (!committed) {
      // A host-provided iterator may ignore cancellation. Do not await its cleanup or allow late chunks to write.
      try {
        const returned = iterator?.return?.();
        void Promise.resolve(returned).catch(() => {});
      } catch {}
    }
    await handle?.close().catch(() => {});
    if (created)
      try {
        await unlink(temporary);
      } catch {
        cleanup = false;
      }
  }
  return Object.freeze({
    path,
    bytesWritten: count,
    complete: true,
    cleanup: cleanup ? "complete" : "temporary-retained",
    ...(cleanup ? {} : { temporaryPath: temporary }),
  });
}
