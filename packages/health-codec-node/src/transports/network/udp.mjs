import { createSocket } from "node:dgram";
import { isIP } from "node:net";
const integer = (ErrorType, v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new ErrorType("input");
  return v;
};
const canonical = (ErrorType, address) => {
  const family = isIP(address);
  if (!family) throw new ErrorType("input");
  try {
    return family === 6
      ? new URL("http://[" + address + "]/").hostname
      : address;
  } catch {
    throw new ErrorType("input");
  }
};
/** Snapshot nested peer/multicast selections at registration,without opening a socket. */
export function snapshotSelectedUdpOptions(input) {
  return {
    ...input,
    remote: { ...input?.remote },
    multicast:
      input?.multicast === undefined ? undefined : { ...input.multicast },
  };
}
/** Read-only selected UDP ingress with explicit optional IPv4 membership. No discovery,device handshake,keepalive or backend installation.
 * UDP cannot exert backpressure:a full owned queue closes visibly,never silently evicts or concatenates datagrams.
 */
export function openSelectedUdpReceiver(input, ErrorType) {
  return openSelectedUdp(input, ErrorType, false);
}
/** Same bounded owner with an explicit immutable destination;no discovery or broadcast. */
export function openSelectedUdpDuplex(input, ErrorType) {
  return openSelectedUdp(input, ErrorType, true);
}
function openSelectedUdp(input, ErrorType, duplex) {
  const o = snapshotSelectedUdpOptions(input),
    local = o.localAddress;
  if (
    typeof local !== "string" ||
    typeof o.remote.address !== "string" ||
    isIP(local) !== isIP(o.remote.address) ||
    !isIP(local)
  )
    throw new ErrorType("input");
  const membership = o.multicast === undefined ? undefined : { ...o.multicast };
  if (duplex && (membership || o.remote.port === undefined))
    throw new ErrorType("input");
  if (
    membership &&
    (isIP(local) !== 4 ||
      typeof membership.group !== "string" ||
      typeof membership.interfaceAddress !== "string" ||
      isIP(membership.group) !== 4 ||
      isIP(membership.interfaceAddress) !== 4 ||
      Number(membership.group.split(".")[0]) < 224 ||
      Number(membership.group.split(".")[0]) > 239)
  )
    throw new ErrorType("input");
  const selected = canonical(ErrorType, o.remote.address),
    localPort = integer(ErrorType, o.localPort, 0, 65535),
    remotePort =
      o.remote.port === undefined
        ? undefined
        : integer(ErrorType, o.remote.port, 1, 65535),
    maxBytes = integer(ErrorType, o.maxBufferedBytes ?? 1048576, 32, 16777216),
    maxPackets = integer(ErrorType, o.maxBufferedDatagrams ?? 256, 1, 4096),
    maxPacket = integer(ErrorType, o.maxDatagramBytes ?? 65507, 32, 65507),
    timeout = integer(ErrorType, o.timeoutMs ?? 15000, 1, 300000),
    closeTimeout = integer(ErrorType, o.closeTimeoutMs ?? 2000, 1, 30000),
    readTimeout =
      o.readTimeoutMs === null
        ? null
        : integer(ErrorType, o.readTimeoutMs ?? 15000, 1, 300000);
  if (o.signal?.aborted) throw new ErrorType("aborted");
  const socket = createSocket({
      type: isIP(local) === 6 ? "udp6" : "udp4",
      reuseAddr: false,
    }),
    queue = new Array(maxPackets);
  let closed = false,
    reason = new ErrorType("closed"),
    pending,
    reading = false,
    queueHead = 0,
    queueTail = 0,
    queued = 0,
    bufferedBytes = 0,
    received = 0,
    delivered = 0,
    rejectedPeers = 0,
    closing,
    writing = false,
    cancelWrite;
  let resolveReady, rejectReady, resolveNative;
  const ready = new Promise((resolve, reject) => {
      resolveReady = resolve;
      rejectReady = reject;
    }),
    nativeClosed = new Promise((resolve) => (resolveNative = resolve));
  void ready.catch(() => {});
  const startup = setTimeout(() => close(new ErrorType("deadline")), timeout),
    abort = () => close(new ErrorType("aborted"));
  o.signal?.addEventListener("abort", abort, { once: true });
  function close(error = new ErrorType("closed")) {
    if (closing) return closing;
    closed = true;
    reason = error;
    clearTimeout(startup);
    o.signal?.removeEventListener("abort", abort);
    rejectReady(error);
    pending?.finish(error);
    cancelWrite?.(error);
    queue.fill(undefined);
    queued = 0;
    bufferedBytes = 0;
    closing = new Promise((resolve) => {
      const timer = setTimeout(() => resolve({ forced: true }), closeTimeout);
      void nativeClosed.then(() => {
        clearTimeout(timer);
        resolve({ forced: false });
      });
    });
    try {
      socket.close();
    } catch {
      /* A pending bind may still complete;listening handler then closes it. */
    }
    return closing;
  }
  socket.on("close", () => {
    resolveNative();
    if (!closed) void close();
  });
  socket.on("error", () => {
    void close(new ErrorType("transport"));
  });
  socket.on("listening", () => {
    if (closed) {
      try {
        socket.close();
      } catch {}
      return;
    }
    try {
      if (membership)
        socket.addMembership(membership.group, membership.interfaceAddress);
    } catch {
      void close(new ErrorType("transport"));
      return;
    }
    clearTimeout(startup);
    resolveReady();
  });
  socket.on("message", (bytes, peer) => {
    if (closed) return;
    if (
      canonical(ErrorType, peer.address) !== selected ||
      (remotePort !== undefined && peer.port !== remotePort)
    ) {
      rejectedPeers++;
      return;
    }
    received++;
    if (!bytes.length || bytes.length > maxPacket) {
      void close(new ErrorType("capacity"));
      return;
    }
    const packet = {
      bytes: new Uint8Array(bytes),
      receivedTimeMs: Date.now(),
      peer: { address: peer.address, port: peer.port },
    };
    if (pending) {
      delivered++;
      pending.finish(undefined, packet);
      return;
    }
    if (queued >= maxPackets || bufferedBytes + bytes.length > maxBytes) {
      void close(new ErrorType("capacity"));
      return;
    }
    queue[queueTail] = packet;
    queueTail = (queueTail + 1) % maxPackets;
    queued++;
    bufferedBytes += bytes.length;
  });
  try {
    socket.bind({ address: local, port: localPort });
  } catch {
    void close(new ErrorType("transport"));
  }
  return Object.freeze({
    ready,
    get closed() {
      return closed;
    },
    close: () => close(),
    ...(duplex
      ? {
          async write(bytes) {
            if (closed) throw reason;
            if (writing) throw new ErrorType("busy");
            if (
              !(bytes instanceof Uint8Array) ||
              !(bytes.buffer instanceof ArrayBuffer) ||
              bytes.buffer.byteLength > 1048576
            )
              throw new ErrorType("input");
            if (!bytes.length || bytes.length > maxPacket)
              throw new ErrorType("capacity");
            const owned = new Uint8Array(bytes);
            writing = true;
            try {
              await ready;
              if (closed) throw reason;
              await new Promise((resolve, reject) => {
                let done = false;
                const finish = (error) => {
                  if (done) return;
                  done = true;
                  clearTimeout(timer);
                  cancelWrite = undefined;
                  error ? reject(error) : resolve();
                };
                const timer = setTimeout(
                  () => close(new ErrorType("deadline")),
                  timeout,
                );
                cancelWrite = finish;
                try {
                  socket.send(owned, remotePort, o.remote.address, (error) => {
                    if (error) {
                      void close(new ErrorType("transport"));
                      return;
                    }
                    finish();
                  });
                } catch {
                  void close(new ErrorType("transport"));
                }
              });
            } finally {
              writing = false;
            }
          },
        }
      : {}),
    /** Actual selected local port is available only after ready;no remote endpoint changes. */
    address() {
      if (closed) throw reason;
      const a = socket.address();
      return { address: a.address, port: a.port };
    },
    stats: () => ({
      received,
      delivered,
      rejectedPeers,
      bufferedDatagrams: queued,
      bufferedBytes,
    }),
    async read() {
      if (closed) throw reason;
      if (reading) throw new ErrorType("busy");
      reading = true;
      try {
        await ready;
        if (closed) throw reason;
        const next = queued ? queue[queueHead] : undefined;
        if (next) {
          queue[queueHead] = undefined;
          queueHead = (queueHead + 1) % maxPackets;
          queued--;
          bufferedBytes -= next.bytes.length;
          delivered++;
          return next;
        }
        return await new Promise((resolve, reject) => {
          let done = false;
          const finish = (e, value) => {
              if (done) return;
              done = true;
              clearTimeout(timer);
              pending = undefined;
              e ? reject(e) : resolve(value);
            },
            timer =
              readTimeout === null
                ? undefined
                : setTimeout(
                    () => close(new ErrorType("deadline")),
                    readTimeout,
                  );
          pending = { finish };
        });
      } finally {
        reading = false;
      }
    },
  });
}
