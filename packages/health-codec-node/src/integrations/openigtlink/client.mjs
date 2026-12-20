import {
  createOpenIgtLinkDecoder,
  OpenIgtLinkError,
} from "health-codec/clinical/openigtlink";
const bound = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new OpenIgtLinkError("input");
  return v;
};
/** Read-only message stream over an explicitly configured raw TCP peer. Never sends scanner controls,GET/STT requests,auto-reconnects or installs a backend. Run the owner in a worker for sustained images. */
export async function connectOpenIgtLink(input) {
  const o = { ...input },
    chunk = bound(o.maxChunkBytes ?? 65536, 1, 16 * 1024 ** 2),
    frameTimeout = bound(o.frameTimeoutMs ?? 30000, 1, 300000),
    readTimeout = bound(o.readTimeoutMs ?? 30000, 1, 300000),
    connectTimeout = bound(o.connectTimeoutMs ?? 10000, 1, 300000),
    closeTimeout = bound(o.closeTimeoutMs ?? 2000, 1, 30000),
    buffer = bound(o.maxBufferedBytes ?? 1048576, 65536, 16 * 1024 ** 2);
  const decoder = createOpenIgtLinkDecoder({ ...o, maxChunkBytes: chunk });
  if (o.signal?.aborted) throw new OpenIgtLinkError("aborted");
  const { openTcpPort } = await import("../../transports/network/tcp-port.mjs");
  let port;
  try {
    port = openTcpPort({
      host: o.host,
      port: o.port,
      signal: o.signal,
      timeoutMs: connectTimeout,
      readTimeoutMs: readTimeout,
      closeTimeoutMs: closeTimeout,
      maxPacketBytes: chunk,
      maxBufferedBytes: buffer,
    });
    await port.ready;
  } catch (e) {
    let receipt;
    try {
      receipt = await port?.close();
    } catch {
      receipt = { forced: true };
    }
    const failure = new OpenIgtLinkError(
      ["input", "aborted", "deadline", "capacity"].includes(e?.code)
        ? e.code
        : "transport",
    );
    if (receipt)
      Object.defineProperty(failure, "closeResult", { value: receipt });
    throw failure;
  }
  let cancelled = false,
    reading = false,
    closing;
  const stop = () => {
    if (!closing) {
      o.signal?.removeEventListener("abort", onAbort);
      decoder.reset();
      closing = port.close();
    }
    return closing;
  };
  const close = () => {
    cancelled = true;
    return stop();
  };
  const onAbort = () => {
    void close();
  };
  o.signal?.addEventListener("abort", onAbort, { once: true });
  if (o.signal?.aborted) onAbort();
  async function* receive() {
    let partialWait = 0;
    try {
      while (true) {
        if (cancelled || o.signal?.aborted)
          throw new OpenIgtLinkError(o.signal?.aborted ? "aborted" : "closed");
        const partial = decoder.stats().pendingBytes > 0,
          remaining = frameTimeout - partialWait;
        if (partial && remaining <= 0) throw new OpenIgtLinkError("deadline");
        const deadline = new AbortController();
        let timedOut = false;
        const timer = partial
          ? setTimeout(
              () => {
                timedOut = true;
                deadline.abort();
              },
              Math.max(1, Math.ceil(remaining)),
            )
          : undefined;
        const started = performance.now();
        let packet;
        try {
          packet = await port.read({ signal: deadline.signal });
        } catch (e) {
          if (timedOut) throw new OpenIgtLinkError("deadline");
          if (cancelled || o.signal?.aborted)
            throw new OpenIgtLinkError(
              o.signal?.aborted ? "aborted" : "closed",
            );
          if (e?.code === "closed") {
            const end = decoder.finish();
            if (end.status === "error") throw new OpenIgtLinkError(end.error);
            return;
          }
          throw new OpenIgtLinkError(
            ["aborted", "deadline", "capacity", "busy"].includes(e?.code)
              ? e.code
              : "transport",
          );
        } finally {
          clearTimeout(timer);
        }
        if (partial) partialWait += performance.now() - started;
        const batch = decoder.push(packet.bytes);
        if (batch.status === "error") void stop();
        for (const message of batch.messages) {
          if (cancelled || o.signal?.aborted)
            throw new OpenIgtLinkError(
              o.signal?.aborted ? "aborted" : "closed",
            );
          yield Object.freeze({ message, readTimeMs: packet.receivedTimeMs });
        }
        if (batch.status === "error") throw new OpenIgtLinkError(batch.error);
        if (batch.messages.length || !batch.pendingBytes) partialWait = 0;
      }
    } finally {
      await stop();
    }
  }
  const generator = receive(),
    messages = Object.freeze({
      [Symbol.asyncIterator]() {
        return this;
      },
      next() {
        if (reading) return Promise.reject(new OpenIgtLinkError("busy"));
        reading = true;
        return generator.next().finally(() => {
          reading = false;
        });
      },
      async return() {
        cancelled = true;
        await stop();
        return generator.return();
      },
    });
  return Object.freeze({
    api: Object.freeze({ port }),
    messages,
    get closed() {
      return cancelled || port.closed;
    },
    stats() {
      return Object.freeze({
        closed: cancelled || port.closed,
        reading,
        ...decoder.stats(),
      });
    },
    close,
  });
}
