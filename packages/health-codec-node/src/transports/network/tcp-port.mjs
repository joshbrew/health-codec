import { Socket, Server, isIP } from "node:net";
import { BytePortError } from "health-codec/local/ports";
const integer = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new BytePortError("input");
  return v;
};
const socketOwners = new WeakSet(),
  serverWaiters = new WeakSet();
function limits(input) {
  const options = { ...input };
  const maxPacket = integer(options.maxPacketBytes ?? 65536, 1, 16 * 1024 ** 2),
    maxBuffered = integer(
      options.maxBufferedBytes ?? 1024 ** 2,
      65536,
      64 * 1024 ** 2,
    ),
    timeout = integer(options.timeoutMs ?? 30000, 1, 300000),
    closeTimeout = integer(options.closeTimeoutMs ?? 2000, 1, 30000);
  const readTimeout =
    options.readTimeoutMs === null
      ? null
      : integer(options.readTimeoutMs ?? timeout, 1, 300000);
  if (options.signal !== undefined && !(options.signal instanceof AbortSignal))
    throw new BytePortError("input");
  if (options.signal?.aborted) throw new BytePortError("aborted");
  return {
    options,
    maxPacket,
    maxBuffered,
    timeout,
    closeTimeout,
    readTimeout,
  };
}
/** Raw TCP dialer for a trusted host IP. No discovery,DNS or framing. */
export function openTcpPort(input) {
  const o = { ...input };
  if (typeof o.host !== "string" || !isIP(o.host))
    throw new BytePortError("input");
  const port = integer(o.port, 1, 65535),
    l = limits(o);
  const socket = new Socket({
    readableHighWaterMark: Math.max(1, l.maxBuffered - 65536),
    writableHighWaterMark: l.maxPacket,
  });
  const result = ownedTcpPort(socket, l, true);
  socket.connect({ host: o.host, port });
  return result;
}
/** Adopt exactly one connected,paused,binary plain TCP socket selected by the host.
 * Ownership transfers on success. No TLS authentication,peer routing or listener is inferred. */
export function adoptTcpPort(socket, input = {}) {
  const l = limits(input);
  if (
    !(socket instanceof Socket) ||
    socketOwners.has(socket) ||
    socket.destroyed ||
    socket.connecting ||
    !socket.readable ||
    !socket.writable ||
    socket.encrypted === true ||
    socket.readableEncoding !== null ||
    socket.readableFlowing === true ||
    socket.listenerCount("data") ||
    socket.listenerCount("readable") ||
    socket.readableHighWaterMark > l.maxBuffered - 65536
  )
    throw new BytePortError("ownership");
  return ownedTcpPort(socket, l, false);
}
function ownedTcpPort(
  socket,
  { options, maxPacket, maxBuffered, timeout, closeTimeout, readTimeout },
  connecting,
) {
  socketOwners.add(socket);
  socket.pause();
  socket.setNoDelay(true);
  let closed = false,
    eof = false,
    reason = new BytePortError("closed"),
    pendingRead,
    writing = false,
    apiReading = false,
    closePromise,
    resolveClosed;
  const nativeClosed = new Promise((resolve) => (resolveClosed = resolve)),
    cancelCalls = new Set();
  let resolveReady, rejectReady;
  const ready = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  void ready.catch(() => {});
  const startupTimer = connecting
    ? setTimeout(() => close(new BytePortError("deadline")), timeout)
    : undefined;
  const abort = () => close(new BytePortError("aborted"));
  options.signal?.addEventListener("abort", abort, { once: true });
  function close(error = new BytePortError("closed")) {
    if (closePromise) return closePromise;
    closed = true;
    reason = error;
    clearTimeout(startupTimer);
    options.signal?.removeEventListener("abort", abort);
    rejectReady(error);
    for (const cancel of [...cancelCalls]) cancel(error);
    socket.destroy();
    closePromise = new Promise((resolve) => {
      const timer = setTimeout(
        () => resolve(Object.freeze({ forced: true })),
        closeTimeout,
      );
      void nativeClosed.then(() => {
        clearTimeout(timer);
        resolve(Object.freeze({ forced: false }));
      });
    });
    return closePromise;
  }
  function deliver() {
    if (closed) return;
    if (socket.readableLength > maxBuffered) {
      void close(new BytePortError("capacity"));
      return;
    }
    if (!pendingRead) return;
    const bytes = socket.read(Math.min(maxPacket, socket.readableLength));
    if (bytes?.length) {
      const finish = pendingRead;
      pendingRead = undefined;
      finish(undefined, {
        transport: "tcp",
        bytes: new Uint8Array(bytes),
        receivedTimeMs: Date.now(),
      });
    } else if (eof) {
      void close();
    }
  }
  socket.on("connect", () => {
    if (closed) {
      socket.destroy();
      return;
    }
    clearTimeout(startupTimer);
    resolveReady();
  });
  socket.on("readable", deliver);
  socket.on("end", () => {
    eof = true;
    deliver();
  });
  socket.on("error", () => {
    void close(new BytePortError("transport"));
  });
  socket.on("close", () => {
    resolveClosed();
    if (!closed) void close();
  });
  function operation(fn, signal, isRead = false) {
    if (closed) return Promise.reject(reason);
    if (signal?.aborted) {
      void close(new BytePortError("aborted"));
      return Promise.reject(new BytePortError("aborted"));
    }
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = (error, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        signal?.removeEventListener("abort", aborted);
        cancelCalls.delete(cancel);
        if (error) reject(error);
        else resolve(value);
      };
      const cancel = (error) => finish(error),
        aborted = () => {
          void close(new BytePortError("aborted"));
        };
      cancelCalls.add(cancel);
      const deadline = isRead ? readTimeout : timeout,
        timer =
          deadline === null
            ? undefined
            : setTimeout(() => close(new BytePortError("deadline")), deadline);
      signal?.addEventListener("abort", aborted, { once: true });
      Promise.resolve()
        .then(async () => {
          await ready;
          if (closed) throw reason;
          return fn(finish);
        })
        .catch((error) => {
          void close(
            error instanceof BytePortError
              ? error
              : new BytePortError("transport"),
          );
        });
    });
  }
  if (!connecting) resolveReady();
  return {
    api: Object.freeze({ socket: () => socket }),
    get closed() {
      return closed;
    },
    ready,
    close: () => close(),
    async read({ signal } = {}) {
      if (pendingRead) throw new BytePortError("busy");
      // Reserve before awaiting connection; a second read cannot queue during startup.
      if (apiReading) throw new BytePortError("busy");
      apiReading = true;
      try {
        return await operation(
          (finish) => {
            pendingRead = finish;
            deliver();
          },
          signal,
          true,
        );
      } finally {
        apiReading = false;
        if (closed) pendingRead = undefined;
      }
    },
    async write(bytes, { signal } = {}) {
      if (
        !(bytes instanceof Uint8Array) ||
        bytes.length > maxPacket ||
        (typeof SharedArrayBuffer !== "undefined" &&
          bytes.buffer instanceof SharedArrayBuffer)
      )
        throw new BytePortError("input");
      if (writing) throw new BytePortError("busy");
      const owned = new Uint8Array(bytes);
      writing = true;
      try {
        await operation(
          (finish) =>
            socket.write(owned, (error) => {
              if (error) {
                void close(new BytePortError("transport"));
                return;
              }
              finish();
            }),
          signal,
        );
      } finally {
        writing = false;
      }
    },
  };
}

/** Await one selected IPU connection on a caller-owned,already-listening server.
 * One accept waiter per server;no other connection listeners may consume it. A peer IP
 * literal is mandatory. Rejected peers are closed;the host listener remains open on
 * success,abort or timeout. No scan,DNS,reconnect,patient routing or TLS is performed. */
export function acceptTcpPort(server, input) {
  const o = { ...input },
    l = limits(o),
    peer = o.peerAddress,
    maxRejected = integer(o.maxRejectedConnections ?? 4, 1, 256);
  if (typeof peer !== "string" || !isIP(peer)) throw new BytePortError("input");
  if (
    !(server instanceof Server) ||
    !server.listening ||
    serverWaiters.has(server) ||
    server.listenerCount("connection")
  )
    throw new BytePortError("ownership");
  serverWaiters.add(server);
  return new Promise((resolve, reject) => {
    let done = false,
      rejected = 0;
    const cleanup = () => {
      clearTimeout(timer);
      o.signal?.removeEventListener("abort", abort);
      server.off("connection", connected);
      server.off("error", failed);
      server.off("close", closed);
      serverWaiters.delete(server);
    };
    const finish = (error, value) => {
      if (done) return;
      done = true;
      cleanup();
      error ? reject(error) : resolve(value);
    };
    const abort = () => finish(new BytePortError("aborted")),
      closed = () => finish(new BytePortError("closed")),
      failed = () => finish(new BytePortError("transport"));
    const connected = (socket) => {
      if (socket.remoteAddress !== peer) {
        socket.destroy();
        if (++rejected >= maxRejected) finish(new BytePortError("ownership"));
        return;
      }
      try {
        const port = adoptTcpPort(socket, l.options);
        finish(undefined, port);
      } catch (e) {
        socket.destroy();
        finish(e instanceof BytePortError ? e : new BytePortError("transport"));
      }
    };
    const timer = setTimeout(
      () => finish(new BytePortError("deadline")),
      l.timeout,
    );
    server.on("connection", connected);
    server.on("error", failed);
    server.on("close", closed);
    o.signal?.addEventListener("abort", abort, { once: true });
    if (o.signal?.aborted) abort();
  });
}
