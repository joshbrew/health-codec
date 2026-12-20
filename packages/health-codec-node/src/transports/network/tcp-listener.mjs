import { createServer, isIP } from "node:net";
import { BytePortError } from "health-codec/local/ports";
export function dataFields(input, keys, E = BytePortError) {
  if (
    !input ||
    typeof input !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(input))
  )
    throw new E("input");
  const out = Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (
      typeof key !== "string" ||
      !keys.includes(key) ||
      !d.enumerable ||
      !("value" in d)
    )
      throw new E("input");
    if (d.value !== undefined) out[key] = d.value;
  }
  return out;
}
const integer = (n, min, max, E) => {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new E("input");
  return n;
};
function ip(value, E) {
  if (typeof value !== "string" || !isIP(value)) throw new E("input");
  try {
    return isIP(value) === 6
      ? new URL("http://[" + value + "]/").hostname
      : value;
  } catch {
    throw new E("input");
  }
}
/** Inert host-policy snapshot. IP literals only,strict matching family,no DNS/discovery. */
export function snapshotTcpListener(input, E = BytePortError) {
  const o = dataFields(
    input,
    [
      "localAddress",
      "localPort",
      "remote",
      "maxChunkBytes",
      "maxBufferedBytes",
      "timeoutMs",
      "closeTimeoutMs",
      "signal",
    ],
    E,
  );
  ip(o.localAddress, E);
  const remote = dataFields(o.remote, ["address", "port"], E);
  ip(remote.address, E);
  if (isIP(o.localAddress) !== isIP(remote.address)) throw new E("input");
  if (remote.port !== undefined) integer(remote.port, 1, 65535, E);
  integer(o.localPort, 0, 65535, E);
  o.maxChunkBytes = integer(o.maxChunkBytes ?? 65536, 1, 1048576, E);
  o.maxBufferedBytes = integer(
    o.maxBufferedBytes ?? 1048576,
    65536,
    16777216,
    E,
  );
  o.timeoutMs = integer(o.timeoutMs ?? 15000, 1, 300000, E);
  o.closeTimeoutMs = integer(o.closeTimeoutMs ?? 2000, 1, 30000, E);
  if (o.signal !== undefined && !(o.signal instanceof AbortSignal))
    throw new E("input");
  return Object.freeze({ ...o, remote: Object.freeze(remote) });
}
/** One read-only incoming TCP connection. Rejected sockets never enter the byte stream.
 * Uses paused/readable mode with no JS packet queue. HWM is a backpressure threshold,
 * not an OS memory limit;checked JS buffer overflow fails closed. Never replaces a peer. */
export function openSelectedTcpListener(input, E = BytePortError) {
  const o = snapshotTcpListener(input, E);
  if (o.signal?.aborted) throw new E("aborted");
  const selectedAddress = ip(o.remote.address, E);
  const server = createServer({
    pauseOnConnect: true,
    allowHalfOpen: true,
    highWaterMark: Math.max(1, o.maxBufferedBytes - 65536),
  });
  server.maxConnections = 2; // One selected socket plus at most one rejecting/closing socket.
  let socket,
    selectedPeer,
    closed = false,
    reason = new E("closed"),
    bound = false,
    bindSettled = false,
    serverDone = false;
  let pending,
    reading = false,
    closing,
    completeClose,
    closeTimer,
    deliveredBytes = 0,
    deliveredChunks = 0,
    rejectedPeers = 0;
  const sockets = new Set();
  let resolveReady, rejectReady;
  const ready = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  void ready.catch(() => {});
  const startup = setTimeout(() => void close(new E("deadline")), o.timeoutMs);
  const abort = () => void close(new E("aborted"));
  o.signal?.addEventListener("abort", abort, { once: true });
  function finishClose() {
    if (closed && serverDone && !sockets.size && completeClose) {
      clearTimeout(closeTimer);
      completeClose({ forced: false });
    }
  }
  function stopServer() {
    if (!bindSettled) return;
    if (!server.listening) {
      serverDone = true;
      finishClose();
      return;
    }
    server.close(() => {
      serverDone = true;
      finishClose();
    });
  }
  function close(error = new E("closed")) {
    if (closing) return closing;
    closed = true;
    reason = error;
    clearTimeout(startup);
    o.signal?.removeEventListener("abort", abort);
    rejectReady(error);
    closing = new Promise((resolve) => {
      completeClose = resolve;
      closeTimer = setTimeout(
        () => resolve({ forced: true }),
        o.closeTimeoutMs,
      );
    });
    pending?.(error);
    for (const s of sockets) s.destroy();
    stopServer();
    finishClose();
    return closing;
  }
  function deliver() {
    if (closed || !socket) return;
    if (socket.readableLength > o.maxBufferedBytes) {
      void close(new E("capacity"));
      return;
    }
    if (!pending) return;
    const available = socket.readableLength;
    if (available) {
      const bytes = socket.read(Math.min(o.maxChunkBytes, available));
      if (bytes?.length) {
        deliveredBytes += bytes.length;
        deliveredChunks++;
        if (
          !Number.isSafeInteger(deliveredBytes) ||
          !Number.isSafeInteger(deliveredChunks)
        ) {
          void close(new E("sequence"));
          return;
        }
        pending(undefined, {
          bytes: new Uint8Array(bytes),
          receivedTimeMs: Date.now(),
        });
        return;
      }
    }
    if (socket.readableEnded) void close();
  }
  server.on("connection", (s) => {
    sockets.add(s);
    s.on("error", () => {
      if (s === socket) void close(new E("transport"));
    });
    s.on("close", () => {
      sockets.delete(s);
      if (s === socket) {
        socket = undefined;
        if (!closed) void close();
      }
      finishClose();
    });
    const address = s.remoteAddress,
      port = s.remotePort;
    let matches = false;
    try {
      matches =
        ip(address, E) === selectedAddress &&
        (o.remote.port === undefined || port === o.remote.port);
    } catch {
      /* A peer reset during acceptance must not escape the event handler. */
    }
    if (closed || socket || !matches) {
      rejectedPeers++;
      s.destroy();
      return;
    }
    socket = s;
    selectedPeer = Object.freeze({
      address,
      port,
    });
    s.setNoDelay(true);
    s.on("readable", deliver);
    s.on("end", () => {
      if (!s.readableLength) void close();
      else deliver();
    });
    // read(0) requests data without consuming bytes or entering flowing mode.
    s.read(0);
    deliver();
  });
  server.on("drop", () => {
    rejectedPeers++;
  });
  server.on("error", () => {
    const wasClosing = closed;
    bindSettled = true;
    void close(new E("transport"));
    // close() may have run while bind was still pending. A failed bind has no
    // listener close event;acknowledge that settled failure without waiting out
    // closeTimeoutMs. A successful late bind uses the listening handler instead.
    if (wasClosing && !bound) stopServer();
  });
  server.on("close", () => {
    serverDone = true;
    finishClose();
  });
  server.on("listening", () => {
    bindSettled = true;
    bound = true;
    clearTimeout(startup);
    if (closed) {
      stopServer();
      return;
    }
    resolveReady();
  });
  try {
    server.listen({
      host: o.localAddress,
      port: o.localPort,
      ipv6Only: isIP(o.localAddress) === 6,
      exclusive: true,
      backlog: 1,
    });
  } catch {
    bindSettled = true;
    void close(new E("transport"));
  }
  return Object.freeze({
    ready,
    get closed() {
      return closed;
    },
    close: () => close(),
    address() {
      if (closed) throw reason;
      if (!bound) throw new E("busy");
      const a = server.address();
      return Object.freeze({ address: a.address, port: a.port });
    },
    stats: () =>
      Object.freeze({
        listening: server.listening,
        closed,
        connected: !!socket && !socket.destroyed,
        peer: selectedPeer ?? null,
        rejectedPeers,
        deliveredBytes,
        deliveredChunks,
        bufferedBytes: socket?.readableLength ?? 0,
        maxBufferedBytes: o.maxBufferedBytes,
      }),
    async read() {
      if (closed) throw reason;
      if (reading) throw new E("busy");
      reading = true;
      try {
        await ready;
        if (closed) throw reason;
        return await new Promise((resolve, reject) => {
          const timer = setTimeout(
            () => void close(new E("deadline")),
            o.timeoutMs,
          );
          pending = (e, v) => {
            clearTimeout(timer);
            pending = undefined;
            e ? reject(e) : resolve(v);
          };
          deliver();
        });
      } finally {
        reading = false;
      }
    },
  });
}
