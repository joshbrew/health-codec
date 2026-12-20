import { settings, plan, decodeOwned, fail } from "./codec.js";
import type {
  IsmrmrdByteSource,
  IsmrmrdOptions,
  IsmrmrdRecording,
  IsmrmrdMessage,
} from "./types.js";
/** No reads until next(); one pending next(),one bounded input tail and one message allocation. Source ownership transfers on open. */
export function openIsmrmrd(
  source: IsmrmrdByteSource,
  options: IsmrmrdOptions = {},
): IsmrmrdRecording {
  const s = settings(options),
    signal = options.signal;
  if (
    !source ||
    typeof source.read !== "function" ||
    typeof source.close !== "function"
  )
    fail("input");
  let closed = false,
    reading = false,
    ended = false,
    tail = new Uint8Array(0),
    receivedBytes = 0,
    messages = 0,
    closing: Promise<void> | undefined;
  const close = () => {
    if (closing) return closing;
    closed = true;
    tail = new Uint8Array(0);
    signal?.removeEventListener("abort", abort);
    return (closing = Promise.resolve().then(() => source.close()));
  };
  const abort = () => {
    void close().catch(() => {});
  };
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) abort();
  const check = () => {
    if (signal?.aborted) fail("aborted");
    if (closed) fail("closed");
  };
  async function fill(
    target: Uint8Array,
    at: number,
    allowEof = false,
  ): Promise<boolean> {
    while (at < target.length) {
      check();
      if (!tail.length) {
        const chunk = await source.read(s.maxChunkBytes, signal);
        check();
        if (chunk === null) {
          if (allowEof && at === 0) return false;
          fail("truncated");
        }
        if (
          !(chunk instanceof Uint8Array) ||
          !chunk.length ||
          chunk.length > s.maxChunkBytes
        )
          fail("bounds");
        tail = new Uint8Array(chunk);
        receivedBytes += chunk.length;
      }
      const n = Math.min(tail.length, target.length - at);
      target.set(tail.subarray(0, n), at);
      tail = tail.subarray(n);
      at += n;
    }
    return true;
  }
  const iterator: AsyncIterableIterator<IsmrmrdMessage> = {
    [Symbol.asyncIterator]() {
      return this;
    },
    async next() {
      if (reading) fail("busy");
      if (ended) return { done: true, value: undefined };
      check();
      reading = true;
      try {
        let prefix = new Uint8Array(2);
        if (!(await fill(prefix, 0, s.allowEof))) {
          ended = true;
          await close();
          return { done: true, value: undefined };
        }
        let p = plan(prefix, s);
        while (p.total === undefined) {
          if (p.prefix > s.maxMessageBytes) fail("bounds");
          const next = new Uint8Array(p.prefix);
          next.set(prefix);
          await fill(next, prefix.length);
          prefix = next;
          p = plan(prefix, s);
        }
        if (p.total > s.maxMessageBytes) fail("bounds");
        const raw = new Uint8Array(p.total);
        raw.set(prefix);
        await fill(raw, prefix.length);
        check();
        const value = decodeOwned(raw, s);
        messages++;
        if (value.kind === "close") {
          if (tail.length) fail("message");
          ended = true;
          await close();
        }
        return { done: false, value };
      } catch (e) {
        await close().catch(() => {});
        throw e;
      } finally {
        reading = false;
      }
    },
    async return() {
      ended = true;
      await close();
      return { done: true, value: undefined };
    },
  };
  return Object.freeze({
    messages: Object.freeze(iterator),
    get closed() {
      return closed;
    },
    close,
    stats() {
      return Object.freeze({
        messages,
        receivedBytes,
        bufferedBytes: tail.length,
        reading,
        closed,
      });
    },
  });
}
/** Browser File/Blob binary stream source. Does not decode HDF5 containers or infer file formats. */
export function ismrmrdBlobSource(blob: Blob): IsmrmrdByteSource {
  if (
    !blob ||
    !Number.isSafeInteger(blob.size) ||
    blob.size < 0 ||
    typeof blob.slice !== "function"
  )
    fail("input");
  let owned: Blob | undefined = blob,
    offset = 0;
  return {
    async read(maxBytes, signal) {
      if (signal?.aborted) fail("aborted");
      if (!owned) fail("closed");
      if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) fail("input");
      if (offset === blob.size) return null;
      const bytes = new Uint8Array(
        await owned.slice(offset, offset + maxBytes).arrayBuffer(),
      );
      if (signal?.aborted) fail("aborted");
      if (!owned) fail("closed");
      offset += bytes.length;
      return bytes;
    },
    async close() {
      owned = undefined;
    },
  };
}
