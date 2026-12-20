import {
  UltrasoundError,
  ultrasoundConnection,
  ultrasoundLimits,
  arrusDevice as definition,
} from "health-codec/clinical/arrus";
import { fileURLToPath } from "node:url";
const owners = new WeakSet();
export const arrusExporterPath = fileURLToPath(
  new URL("./health_codec_arrus.py", import.meta.url),
);
const bound = (v, d, max) => {
  v ??= d;
  if (!Number.isSafeInteger(v) || v < 1 || v > max)
    throw new UltrasoundError("input");
  return v;
};
function settings(o = {}) {
  if (!o || typeof o !== "object" || Array.isArray(o))
    throw new UltrasoundError("input");
  // Validate through the core constructor before any connection is attempted.
  const codec = ultrasoundLimits(o.codec);
  return {
    codec,
    timeoutMs: bound(o.timeoutMs, 30000, 300000),
    connectTimeoutMs: bound(o.connectTimeoutMs, 10000, 300000),
  };
}
/** A paused socket is exclusively owned until close. Host owns listening, peer authentication and connection limits. */
export function adoptArrusSocket(socket, options = {}) {
  const s = settings(options);
  if (owners.has(socket)) throw new UltrasoundError("ownership");
  if (
    !socket ||
    [
      "on",
      "off",
      "once",
      "read",
      "pause",
      "destroy",
      "setNoDelay",
      "listenerCount",
    ].some((k) => typeof socket[k] !== "function") ||
    socket.destroyed ||
    socket.connecting ||
    socket.readableEncoding ||
    socket.readableFlowing === true ||
    socket.listenerCount("data") ||
    socket.listenerCount("readable") ||
    !Number.isSafeInteger(socket.readableHighWaterMark) ||
    socket.readableHighWaterMark > 1048576
  )
    throw new UltrasoundError("input");
  if (
    options.security === "tls"
      ? socket.encrypted !== true || socket.authorized !== true
      : options.security !== "plain" || socket.encrypted === true
  )
    throw new UltrasoundError("input");
  if (options.signal?.aborted) throw new UltrasoundError("aborted");
  owners.add(socket);
  socket.pause();
  socket.setNoDelay(true);
  let closed = false,
    error,
    ended = socket.readableEnded,
    wake;
  const notify = () => wake?.(),
    onError = () => {
      error = new UltrasoundError("io");
      notify();
    },
    onEnd = () => {
      ended = true;
      notify();
    },
    onClose = () => {
      ended = true;
      notify();
    };
  socket.on("error", onError);
  socket.on("end", onEnd);
  socket.on("close", onClose);
  const source = {
    socket,
    async read(max, signal) {
      while (true) {
        if (signal.aborted) throw new UltrasoundError("aborted");
        if (closed) throw new UltrasoundError("closed");
        // Drain complete earlier bytes before reporting a later transport failure.
        const available = socket.readableLength;
        if (available) {
          const chunk = socket.read(Math.min(max, available));
          if (chunk !== null) return chunk;
        }
        if (error) throw error;
        if (ended || socket.readableEnded) return null;
        await new Promise((resolve, reject) => {
          const finish = () => {
              cleanup();
              resolve();
            },
            abort = () => {
              cleanup();
              reject(new UltrasoundError("aborted"));
            },
            cleanup = () => {
              wake = undefined;
              socket.off("readable", finish);
              signal.removeEventListener("abort", abort);
            };
          wake = finish;
          socket.once("readable", finish);
          signal.addEventListener("abort", abort, { once: true });
          if (signal.aborted) abort();
          else if (socket.readableLength || ended || error) finish();
        });
      }
    },
    async close() {
      if (closed) return;
      closed = true;
      options.signal?.removeEventListener("abort", abort);
      notify();
      socket.destroy();
    },
  };
  const connection = ultrasoundConnection(source, {
      ...s.codec,
      timeoutMs: s.timeoutMs,
    }),
    abort = () => void connection.close().catch(() => {});
  options.signal?.addEventListener("abort", abort, { once: true });
  return connection;
}
/** Connect only to an explicit exporter endpoint. No ARRUS/Python/GPU download, hardware session, scan or automatic reconnect. */
export async function connectArrus(options) {
  const s = settings(options),
    e = options?.endpoint;
  if (
    !e ||
    typeof e.host !== "string" ||
    !e.host.length ||
    e.host.length > 253 ||
    /[\x00-\x20\x7f]/.test(e.host) ||
    !Number.isInteger(e.port) ||
    e.port < 1 ||
    e.port > 65535 ||
    !["plain", "tls"].includes(e.security)
  )
    throw new UltrasoundError("input");
  if (options.signal?.aborted) throw new UltrasoundError("aborted");
  let socket;
  const transport =
    e.security === "tls" ? await import("node:tls") : await import("node:net");
  try {
    await new Promise((resolve, reject) => {
      const finish = (err) => {
          clearTimeout(timer);
          options.signal?.removeEventListener("abort", abort);
          socket.off("error", onError);
          socket.off("close", onClose);
          socket.off(event, onReady);
          if (err) {
            socket.destroy();
            reject(err);
          } else resolve();
        },
        abort = () => finish(new UltrasoundError("aborted")),
        onError = () => finish(new UltrasoundError("io")),
        onClose = () => finish(new UltrasoundError("io")),
        event = e.security === "tls" ? "secureConnect" : "connect",
        onReady = () => {
          if (e.security === "tls" && !socket.authorized)
            finish(new UltrasoundError("io"));
          else finish();
        };
      const params = {
        host: e.host,
        port: e.port,
        readableHighWaterMark: 65536,
      };
      socket =
        e.security === "tls"
          ? transport.connect({
              ...params,
              ca: e.ca,
              cert: e.cert,
              key: e.key,
              servername: e.servername ?? e.host,
              rejectUnauthorized: true,
              minVersion: "TLSv1.2",
            })
          : transport.createConnection(params);
      const timer = setTimeout(
        () => finish(new UltrasoundError("timeout")),
        s.connectTimeoutMs,
      );
      socket.once("error", onError);
      socket.once("close", onClose);
      socket.once(event, onReady);
      options.signal?.addEventListener("abort", abort, { once: true });
      if (options.signal?.aborted) abort();
    });
    return adoptArrusSocket(socket, { ...options, security: e.security });
  } catch (e) {
    socket?.destroy();
    throw e instanceof UltrasoundError ? e : new UltrasoundError("io");
  }
}
export function arrusDevice() {
  return definition({
    connect: (input, signal) => connectArrus({ ...input, signal }),
  });
}
