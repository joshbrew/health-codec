import {
  createMllpDecoder,
  encodeMllp,
  parseHl7V2,
  Hl7V2Error,
} from "health-codec/clinical/hl7-v2";
const owners = new WeakSet();
export class Hl7LinkError extends Error {
  constructor(code, delivery) {
    super(`HL7 link ${code}`);
    this.name = "Hl7LinkError";
    this.code = code;
    if (delivery) this.delivery = delivery;
  }
}
const integer = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new Hl7LinkError("input");
  return v;
};
function limits(o) {
  if (
    o.parse !== undefined &&
    (!o.parse || typeof o.parse !== "object" || Array.isArray(o.parse))
  )
    throw new Hl7LinkError("input");
  if (
    o.parse?.encoding !== undefined &&
    !["ascii", "utf-8", "iso-8859-1"].includes(o.parse.encoding)
  )
    throw new Hl7LinkError("input");
  for (const [key, min, max] of [
    ["maxSegments", 1, 16384],
    ["maxFields", 12, 1048576],
    ["maxFieldsPerSegment", 12, 4096],
  ])
    if (o.parse?.[key] !== undefined) integer(o.parse[key], min, max);
  const message = integer(o.maxMessageBytes ?? 1048576, 16, 16777216),
    chunk = integer(o.maxChunkBytes ?? 65536, 1, 1048576),
    buffer = integer(o.maxBufferedBytes ?? 262144, 131072, 16777216);
  return {
    message,
    chunk,
    buffer,
    frames: integer(o.maxFramesPerChunk ?? 64, 1, 4096),
    read: integer(o.readTimeoutMs ?? 30000, 1, 300000),
    frame: integer(o.frameTimeoutMs ?? 30000, 1, 300000),
    write: integer(o.writeTimeoutMs ?? 10000, 1, 300000),
    close: integer(o.closeTimeoutMs ?? 2000, 1, 30000),
  };
}
/** Own one already-connected paused binary socket. TLS adoption requires an authenticated native peer; listeners/authorization belong to the host. No automatic ACK/reconnect/replay. */
export function adoptHl7V2Socket(socket, input) {
  const o = { ...input },
    l = limits(o);
  if (socket && owners.has(socket)) throw new Hl7LinkError("ownership");
  if (
    !["plain", "tls"].includes(o.security) ||
    !socket ||
    [
      "on",
      "once",
      "off",
      "pause",
      "read",
      "write",
      "destroy",
      "setNoDelay",
      "listenerCount",
    ].some((k) => typeof socket[k] !== "function") ||
    socket.destroyed ||
    socket.connecting ||
    (socket.readableEncoding ?? null) !== null ||
    socket.listenerCount("data") ||
    socket.listenerCount("readable") ||
    socket.readableFlowing === true ||
    !Number.isSafeInteger(socket.readableHighWaterMark) ||
    socket.readableHighWaterMark > l.buffer - 65536
  )
    throw new Hl7LinkError("input");
  if (
    (o.security === "tls" &&
      (socket.encrypted !== true || socket.authorized !== true)) ||
    (o.security === "plain" && socket.encrypted === true)
  )
    throw new Hl7LinkError("tls");
  if (o.signal?.aborted) throw new Hl7LinkError("aborted");
  const parser = { ...o.parse, maxMessageBytes: l.message };
  // Validate codec options before acquiring ownership or changing socket listeners.
  const decoder = createMllpDecoder({
    maxMessageBytes: l.message,
    maxChunkBytes: l.chunk,
    maxFramesPerChunk: l.frames,
  });
  if (
    parser.encoding !== undefined &&
    !["ascii", "utf-8", "iso-8859-1"].includes(parser.encoding)
  )
    throw new Hl7LinkError("input");
  for (const [key, min, max] of [
    ["maxSegments", 1, 16384],
    ["maxFields", 12, 1048576],
    ["maxFieldsPerSegment", 12, 4096],
  ])
    if (parser[key] !== undefined) integer(parser[key], min, max);
  owners.add(socket);
  socket.pause();
  socket.setNoDelay(true);
  let closed = false,
    cancelled = false,
    ended = false,
    failure,
    waiting,
    writeCancel,
    writing = false,
    reading = false,
    closePromise,
    resolveNativeClose;
  const nativeClosed = new Promise((resolve) => (resolveNativeClose = resolve));
  function stop(error = new Hl7LinkError("closed")) {
    if (closePromise) return closePromise;
    closed = true;
    failure = error;
    o.signal?.removeEventListener("abort", abort);
    waiting?.(error);
    writeCancel?.(new Hl7LinkError(error.code, "unknown"));
    socket.off("readable", deliver);
    socket.off("end", end);
    closePromise = new Promise((resolve) => {
      const timer = setTimeout(() => resolve({ forced: true }), l.close);
      void nativeClosed.then(() => {
        clearTimeout(timer);
        resolve({ forced: false });
      });
    });
    socket.destroy();
    return closePromise;
  }
  const abort = () => {
    cancelled = true;
    void stop(new Hl7LinkError("aborted"));
  };
  function deliver() {
    if (closed) return;
    if (socket.readableLength > l.buffer) {
      void stop(new Hl7LinkError("capacity"));
      return;
    }
    if (!waiting) return;
    const bytes = socket.read(Math.min(l.chunk, socket.readableLength));
    if (bytes?.length) {
      if (!(bytes instanceof Uint8Array)) {
        void stop(new Hl7LinkError("input"));
        return;
      }
      waiting(undefined, { bytes, readTimeMs: Date.now() });
    } else if (ended) waiting(undefined, null);
  }
  const end = () => {
    ended = true;
    deliver();
  };
  socket.on("readable", deliver);
  socket.on("end", end);
  socket.on("error", () => {
    void stop(new Hl7LinkError("transport"));
  });
  socket.once("close", () => {
    owners.delete(socket);
    resolveNativeClose();
    if (!closed && !ended) void stop(new Hl7LinkError("closed"));
    else if (ended) deliver();
  });
  o.signal?.addEventListener("abort", abort, { once: true });
  if (o.signal?.aborted) abort();
  function chunk(timeout) {
    if (closed) return Promise.reject(failure);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        void stop(new Hl7LinkError("deadline"));
      }, timeout);
      waiting = (error, value) => {
        waiting = undefined;
        clearTimeout(timer);
        if (error) reject(error);
        else resolve(value);
      };
      deliver();
    });
  }
  async function* receive() {
    let partialWait = 0;
    try {
      while (true) {
        const partial = decoder.stats().pendingBytes > 0,
          remaining = l.frame - partialWait;
        if (partial && remaining <= 0) throw new Hl7LinkError("deadline");
        const start = performance.now(),
          packet = await chunk(
            partial
              ? Math.min(l.read, Math.max(1, Math.ceil(remaining)))
              : l.read,
          );
        if (partial) partialWait += performance.now() - start;
        if (packet === null) {
          const tail = decoder.finish();
          if (tail.status === "error")
            throw new Hl7LinkError(
              tail.error === "truncated" ? "truncated" : "frame",
            );
          return;
        }
        const { bytes, readTimeMs } = packet;
        const batch = decoder.push(bytes);
        // Frames before a later damaged byte remain inspectable, but the damaged connection cannot send ACKs.
        const framingError =
          batch.status === "error"
            ? new Hl7LinkError(
                batch.error === "capacity" ? "capacity" : "frame",
              )
            : undefined;
        if (framingError) void stop(framingError);
        for (const frame of batch.frames) {
          if (cancelled)
            throw new Hl7LinkError(o.signal?.aborted ? "aborted" : "closed");
          if (closed && !framingError) throw failure;
          const message = parseHl7V2(frame.payload, parser);
          yield Object.freeze({ frame, message, readTimeMs });
        }
        if (framingError) throw framingError;
        if (batch.frames.length || !batch.pendingBytes) partialWait = 0;
      }
    } catch (error) {
      const reason =
        error instanceof Hl7LinkError
          ? error
          : new Hl7LinkError(
              error instanceof Hl7V2Error ? "message" : "transport",
            );
      void stop(reason);
      throw reason;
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
        if (reading) return Promise.reject(new Hl7LinkError("busy"));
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
    api: Object.freeze({ socket }),
    messages,
    get closed() {
      return closed;
    },
    stats() {
      return Object.freeze({
        closed,
        bufferedSocketBytes: socket.readableLength,
        pendingFrameBytes: decoder.stats().pendingBytes,
        reading,
        writing,
      });
    },
    close: () => {
      cancelled = true;
      return stop();
    },
    async send(payload) {
      if (closed || socket.destroyed)
        throw new Hl7LinkError("closed", "not-sent");
      if (writing) throw new Hl7LinkError("busy", "not-sent");
      let frame;
      try {
        const message = parseHl7V2(payload, parser);
        frame = encodeMllp(message.raw, l.message);
      } catch {
        throw new Hl7LinkError("message", "not-sent");
      }
      writing = true;
      try {
        return await new Promise((resolve, reject) => {
          let done = false;
          const finish = (error) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            writeCancel = undefined;
            if (error) reject(error);
            else
              resolve(
                Object.freeze({ status: "written", bytes: frame.length }),
              );
          };
          const timer = setTimeout(() => {
            void stop(new Hl7LinkError("deadline"));
          }, l.write);
          writeCancel = finish;
          try {
            socket.write(frame, (error) => {
              if (error) {
                void stop(new Hl7LinkError("transport"));
                return;
              }
              finish();
            });
          } catch {
            void stop(new Hl7LinkError("transport"));
          }
        });
      } finally {
        writing = false;
      }
    },
  });
}
/** Explicit one-peer TCP or verified TLS connection. Node's selected built-in transport is imported only here. No listener,discovery,SDK/package download,automatic ACK or retransmission. */
export async function connectHl7V2(input) {
  const o = { ...input },
    l = limits(o),
    e = { ...o.endpoint };
  o.parse = o.parse === undefined ? undefined : { ...o.parse };
  if (
    !["plain", "tls"].includes(e.security) ||
    typeof e.host !== "string" ||
    !e.host ||
    e.host.length > 253 ||
    /[\s\x00-\x1f/@?#\\]/.test(e.host) ||
    Object.hasOwn(e, "rejectUnauthorized")
  )
    throw new Hl7LinkError("input");
  integer(e.port, 1, 65535);
  const timeout = integer(o.connectTimeoutMs ?? 10000, 1, 300000);
  if (
    e.servername !== undefined &&
    (typeof e.servername !== "string" ||
      !e.servername ||
      e.servername.length > 253 ||
      !/^[A-Za-z0-9.-]+$/.test(e.servername))
  )
    throw new Hl7LinkError("input");
  const pem = (value) => {
    if (value === undefined) return undefined;
    if (
      typeof value === "string" &&
      value.length > 0 &&
      value.length <= 1048576
    )
      return value;
    if (
      value instanceof Uint8Array &&
      value.buffer instanceof ArrayBuffer &&
      value.length > 0 &&
      value.length <= 1048576
    )
      return new Uint8Array(value);
    throw new Hl7LinkError("input");
  };
  const ca = Array.isArray(e.ca)
      ? e.ca.length > 0 && e.ca.length <= 16
        ? e.ca.map(pem)
        : (() => {
            throw new Hl7LinkError("input");
          })()
      : pem(e.ca),
    cert = pem(e.cert),
    key = pem(e.key);
  if (
    e.security === "plain" &&
    [e.servername, ca, cert, key].some((v) => v !== undefined)
  )
    throw new Hl7LinkError("input");
  if (o.signal?.aborted) throw new Hl7LinkError("aborted");
  const transport = await import(
    e.security === "tls" ? "node:tls" : "node:net"
  );
  if (o.signal?.aborted) throw new Hl7LinkError("aborted");
  return new Promise((resolve, reject) => {
    let socket;
    try {
      socket =
        e.security === "tls"
          ? transport.connect({
              host: e.host,
              port: e.port,
              servername:
                e.servername ??
                (e.host.includes(":") || /^\d+\.\d+\.\d+\.\d+$/.test(e.host)
                  ? undefined
                  : e.host),
              ca,
              cert,
              key,
              minVersion: "TLSv1.2",
              rejectUnauthorized: true,
              readableHighWaterMark: l.buffer - 65536,
            })
          : transport.createConnection({
              host: e.host,
              port: e.port,
              readableHighWaterMark: l.buffer - 65536,
            });
    } catch {
      reject(new Hl7LinkError(e.security === "tls" ? "tls" : "transport"));
      return;
    }
    let done = false;
    const finish = (error) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      o.signal?.removeEventListener("abort", abort);
      if (error) {
        socket.destroy();
        reject(error);
        return;
      }
      try {
        resolve(adoptHl7V2Socket(socket, { ...o, security: e.security }));
      } catch {
        socket.destroy();
        reject(new Hl7LinkError("input"));
      }
    };
    const abort = () => finish(new Hl7LinkError("aborted")),
      timer = setTimeout(() => finish(new Hl7LinkError("deadline")), timeout);
    socket.once(e.security === "tls" ? "secureConnect" : "connect", () =>
      finish(),
    );
    socket.on("error", () => {
      if (!done)
        finish(new Hl7LinkError(e.security === "tls" ? "tls" : "transport"));
    });
    socket.once("close", () => {
      if (!done) finish(new Hl7LinkError("closed"));
    });
    o.signal?.addEventListener("abort", abort, { once: true });
    if (o.signal?.aborted) abort();
  });
}
