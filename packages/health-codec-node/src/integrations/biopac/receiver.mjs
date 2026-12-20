import { Worker } from "node:worker_threads";
import { isIP } from "node:net";
import { createSource } from "health-codec";
import {
  BiopacError,
  biopacStreamDevice,
  validateBiopacBinaryLayout,
} from "health-codec/local/biopac";
const leases = new Set();
const integer = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new BiopacError("input");
  return n;
};
const ip = (s, bind = false) => {
  if (
    typeof s !== "string" ||
    isIP(s) !== 4 ||
    (!bind && s === "0.0.0.0") ||
    s === "255.255.255.255" ||
    Number(s.split(".")[0]) >= 224
  )
    throw new BiopacError("input");
  return s;
};
function pin(o) {
  if (
    !o ||
    !["tcp", "udp"].includes(o.transport) ||
    !Array.isArray(o.streams) ||
    !o.streams.length ||
    o.streams.length > 16
  )
    throw new BiopacError("input");
  const ids = new Set(),
    ports = new Set();
  const streams = o.streams.map((s) => {
    if (
      !s ||
      typeof s.id !== "string" ||
      !s.id.length ||
      s.id.length > 128 ||
      /[\x00-\x1f]/.test(s.id) ||
      ids.has(s.id)
    )
      throw new BiopacError("input");
    ids.add(s.id);
    const port = integer(s.port, 0, 65535);
    if (port && ports.has(port)) throw new BiopacError("input");
    ports.add(port);
    return {
      id: s.id,
      port,
      layout: validateBiopacBinaryLayout(s.layout),
      ...(o.transport === "tcp"
        ? {
            startIndex: integer(
              s.startIndex,
              0,
              Number.MAX_SAFE_INTEGER - 2147483647,
            ),
          }
        : {
            packetBytes: integer(s.packetBytes, 8, 65507),
            ...(s.remotePort === undefined
              ? {}
              : { remotePort: integer(s.remotePort, 1, 65535) }),
            ...(s.expectedStartIndex === undefined
              ? {}
              : {
                  expectedStartIndex: integer(
                    s.expectedStartIndex,
                    0,
                    4294967295,
                  ),
                }),
          }),
    };
  });
  const frames = integer(o.maxFramesPerSegment ?? 256, 1, 4096);
  if (
    streams.reduce((n, s) => n + s.layout.channels.length * frames, 0) > 262144
  )
    throw new BiopacError("capacity");
  return {
    transport: o.transport,
    localAddress: ip(o.localAddress, true),
    remoteAddress: ip(o.remoteAddress),
    source: createSource(o.source),
    streams,
    maxFramesPerSegment: frames,
    maxBufferedPackets: integer(o.maxBufferedPackets ?? 256, 1, 4096),
    maxBufferedBytes: integer(o.maxBufferedBytes ?? 8388608, 4096, 67108864),
    receiveBufferBytes: integer(o.receiveBufferBytes ?? 1048576, 8192, 8388608),
    timeoutMs: integer(o.timeoutMs ?? 5000, 1, 300000),
    closeTimeoutMs: integer(o.closeTimeoutMs ?? 2000, 1, 30000),
  };
}
/** Starts only the selected built-in socket worker. Ready means listeners bound,not acquisition started or source authenticated.
 * Worker continuously drains into a bounded ring;one read/inspect request at a time;no vendor controls,reconnect or backend install. */
export async function openBiopacReceiver(input) {
  const o = pin(input),
    signal = input.signal;
  if (
    signal !== undefined &&
    (!signal ||
      typeof signal.aborted !== "boolean" ||
      typeof signal.addEventListener !== "function" ||
      typeof signal.removeEventListener !== "function")
  )
    throw new BiopacError("input");
  if (signal?.aborted) throw new BiopacError("aborted");
  const lease = JSON.stringify([
    o.source.targetUserId,
    o.source.connectionId,
    o.source.deviceId,
  ]);
  if (leases.has(lease)) throw new BiopacError("ownership");
  leases.add(lease);
  let worker;
  try {
    worker = new Worker(new URL("./worker.mjs", import.meta.url), {
      workerData: o,
      resourceLimits: { maxOldGenerationSizeMb: 64, stackSizeMb: 4 },
    });
  } catch {
    leases.delete(lease);
    throw new BiopacError("transport");
  }
  let closed = false,
    exited = false,
    lastFailure,
    pending,
    id = 0,
    closing,
    addresses = [],
    stats = {
      receivedPackets: 0,
      queuedPackets: 0,
      queuedBytes: 0,
      rejectedPeers: 0,
      endedStreams: [],
      closed: false,
    };
  let readyResolve, readyReject, exitResolve;
  const ready = new Promise((r, j) => {
      readyResolve = r;
      readyReject = j;
    }),
    exit = new Promise((r) => (exitResolve = r));
  void ready.catch(() => {});
  const fail = (code) => {
    lastFailure ??= new BiopacError(code);
    closed = true;
    readyReject(lastFailure);
    pending?.reject(lastFailure);
  };
  const abort = () => {
    fail("aborted");
    void close();
  };
  signal?.addEventListener("abort", abort, { once: true });
  const send = (method) => {
    if (closed && method !== "close")
      return Promise.reject(lastFailure ?? new BiopacError("closed"));
    if (pending) return Promise.reject(new BiopacError("busy"));
    return new Promise((resolve, reject) => {
      const n = ++id,
        timer = setTimeout(() => {
          fail("deadline");
          void close();
        }, o.timeoutMs);
      pending = {
        id: n,
        resolve: (v) => {
          clearTimeout(timer);
          pending = undefined;
          resolve(v);
        },
        reject: (e) => {
          clearTimeout(timer);
          pending = undefined;
          reject(e);
        },
      };
      try {
        worker.postMessage({ id: n, method });
      } catch {
        fail("transport");
        void close();
      }
    });
  };
  const close = () => {
    if (closing) return closing;
    closed = true;
    pending?.reject(lastFailure ?? new BiopacError("closed"));
    closing = new Promise((resolve) => {
      let forced = false;
      const timer = setTimeout(() => {
        forced = true;
        void worker.terminate().finally(() => resolve({ forced: true }));
      }, o.closeTimeoutMs);
      exit.then(() => {
        clearTimeout(timer);
        resolve({ forced });
      });
      if (!exited)
        try {
          worker.postMessage({ id: ++id, method: "close" });
        } catch {
          forced = true;
          void worker.terminate();
        }
    });
    return closing;
  };
  worker.on("message", (m) => {
    if (m?.stats) stats = m.stats;
    if (m?.type === "ready") {
      addresses = Object.freeze(m.addresses.map((a) => Object.freeze(a)));
      readyResolve();
    } else if (m?.type === "failed") {
      fail(
        ["input", "format", "capacity", "transport", "closed"].includes(m.code)
          ? m.code
          : "transport",
      );
    } else if (m?.type === "reply" && pending?.id === m.id) {
      if (m.code) {
        fail(
          ["closed", "busy", "capacity", "format", "transport"].includes(m.code)
            ? m.code
            : "transport",
        );
        void close();
      } else pending.resolve(m.value);
    }
  });
  worker.on("error", () => {
    fail("transport");
    void close();
  });
  worker.on("exit", () => {
    exited = true;
    closed = true;
    leases.delete(lease);
    signal?.removeEventListener("abort", abort);
    readyReject(lastFailure ?? new BiopacError("closed"));
    pending?.reject(lastFailure ?? new BiopacError("closed"));
    exitResolve();
  });
  const timer = setTimeout(() => {
    fail("deadline");
    void close();
  }, o.timeoutMs);
  if (signal?.aborted) abort();
  try {
    await ready;
    if (closed) throw lastFailure ?? new BiopacError("closed");
  } catch (e) {
    await close();
    throw e;
  } finally {
    clearTimeout(timer);
  }
  return Object.freeze({
    get closed() {
      return closed;
    },
    get lastFailure() {
      return lastFailure;
    },
    get addresses() {
      return addresses;
    },
    read: () => send("read"),
    inspect: () => send("stats"),
    stats: () => Object.freeze({ ...structuredClone(stats), closed }),
    close,
  });
}
/** Trusted pinned registration;common setup input cannot override sockets,source,layout or control policy. */
export function biopacDevice(mapping, input) {
  const o = pin(input);
  return biopacStreamDevice(mapping, {
    connect: (_input, signal) => openBiopacReceiver({ ...o, signal }),
  });
}
