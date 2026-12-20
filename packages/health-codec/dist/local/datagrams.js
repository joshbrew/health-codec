// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/local/datagrams.ts
var leases = /* @__PURE__ */ new WeakSet();
async function connectDatagramFeed(input, ErrorType, project) {
  const bound = (n, min, max) => {
    if (!Number.isSafeInteger(n) || n < min || n > max)
      throw new ErrorType("input");
    return n;
  };
  const o = { ...input }, source = createSource(o.source), timeout = bound(o.timeoutMs ?? 15e3, 1, 3e5), closeTimeout = bound(o.closeTimeoutMs ?? 2e3, 1, 3e4), maxDatagramBytes = bound(o.maxDatagramBytes ?? 65507, 32, 65507), maxPacketsPerDatagram = bound(o.maxPacketsPerDatagram ?? 256, 1, 4096);
  if (typeof o.openDatagrams !== "function") throw new ErrorType("input");
  let port, closed = false, terminal, closing, datagrams = 0, packets = 0;
  const slots = /* @__PURE__ */ new Set();
  if (o.allowWrites !== void 0 && typeof o.allowWrites !== "boolean")
    throw new ErrorType("input");
  const life = new AbortController(), inFlight = /* @__PURE__ */ new Set(), cancels = /* @__PURE__ */ new Set();
  const normalize = (e) => e instanceof ErrorType ? e : new ErrorType("transport");
  const check = () => {
    if (closed || o.signal?.aborted)
      throw terminal ?? new ErrorType(o.signal?.aborted ? "aborted" : "closed");
  };
  const track = (p) => {
    inFlight.add(p);
    void p.finally(() => inFlight.delete(p)).catch(() => {
    });
    return p;
  };
  function close() {
    if (closing) return closing;
    closed = true;
    o.signal?.removeEventListener("abort", aborted);
    for (const cancel of [...cancels])
      cancel(terminal ?? new ErrorType("closed"));
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (forced) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve({
          forced,
          portClosed: port?.closed ?? false,
          nativeAcquisitionStopped: false
        });
      }, timer = setTimeout(() => finish(true), closeTimeout);
      if (!port) {
        finish(true);
        return;
      }
      const p = port;
      Promise.resolve().then(async () => {
        const result = await p.close();
        await Promise.allSettled([...inFlight]);
        const clean = !result.forced && p.closed;
        if (clean && !done) leases.delete(p);
        return clean;
      }).then(
        (clean) => finish(!clean),
        () => finish(true)
      );
    });
    life.abort();
    return closing;
  }
  const aborted = () => {
    terminal = new ErrorType("aborted");
    void close();
  };
  async function run(fn, slot = "read") {
    check();
    if (slots.has(slot)) throw new ErrorType("busy");
    slots.add(slot);
    try {
      return await new Promise((resolve, reject) => {
        let done = false;
        const finish = (e, value) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          cancels.delete(cancel);
          e ? reject(e) : resolve(value);
        }, cancel = (e) => finish(e), timer = setTimeout(() => {
          terminal = new ErrorType("deadline");
          finish(terminal);
          void close();
        }, timeout);
        cancels.add(cancel);
        Promise.resolve().then(() => {
          check();
          return fn();
        }).then(
          (v) => {
            try {
              check();
              finish(void 0, v);
            } catch (e) {
              finish(normalize(e));
            }
          },
          (e) => finish(normalize(e))
        );
      });
    } catch (e) {
      terminal = normalize(e);
      await close();
      throw terminal;
    } finally {
      slots.delete(slot);
    }
  }
  o.signal?.addEventListener("abort", aborted, { once: true });
  await run(async () => {
    const candidate = await o.openDatagrams(life.signal);
    if (!candidate || candidate.closed || leases.has(candidate) || typeof candidate.read !== "function" || typeof candidate.close !== "function" || o.allowWrites === true && typeof candidate.write !== "function" || !candidate.ready || typeof candidate.ready.then !== "function")
      throw new ErrorType("ownership");
    leases.add(candidate);
    void Promise.resolve(candidate.ready).catch(() => {
    });
    if (closed) {
      void Promise.resolve().then(() => candidate.close()).then((r) => {
        if (!r.forced && candidate.closed) leases.delete(candidate);
      }).catch(() => {
      });
      throw terminal ?? new ErrorType("closed");
    }
    port = candidate;
    await track(candidate.ready);
    check();
  });
  return Object.freeze({
    get closed() {
      return closed;
    },
    close,
    write: async (bytes) => {
      if (o.allowWrites !== true) throw new ErrorType("input");
      if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || bytes.buffer.byteLength > 1048576)
        throw new ErrorType("input");
      if (!bytes.length || bytes.length > maxDatagramBytes)
        throw new ErrorType("capacity");
      const owned = new Uint8Array(bytes);
      return run(async () => {
        await track(
          Promise.resolve().then(() => {
            check();
            return port.write(owned);
          })
        );
      }, "write");
    },
    stats: () => ({ datagrams, packets }),
    read: () => run(async () => {
      const d = await track(
        Promise.resolve().then(() => {
          check();
          return port.read();
        })
      );
      check();
      if (!d || !(d.bytes instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && d.bytes.buffer instanceof SharedArrayBuffer || !Number.isFinite(d.receivedTimeMs) || d.peer !== void 0 && (!d.peer || typeof d.peer.address !== "string" || !Number.isInteger(d.peer.port) || d.peer.port < 1 || d.peer.port > 65535))
        throw new ErrorType("format");
      if (d.bytes.length > maxDatagramBytes) throw new ErrorType("capacity");
      const result = project(d, {
        source,
        index: datagrams,
        maxDatagramBytes,
        maxPacketsPerDatagram
      });
      bound(result.packetCount, 0, maxPacketsPerDatagram);
      packets += result.packetCount;
      datagrams++;
      return result.batch;
    })
  });
}
export {
  connectDatagramFeed
};
