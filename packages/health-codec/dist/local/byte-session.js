// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/local/byte-session.ts
import { BytePortError } from "./ports.js";
var leases = /* @__PURE__ */ new WeakSet();
var duplexFences = /* @__PURE__ */ new WeakMap();
var taskFences = /* @__PURE__ */ new WeakMap();
function runByteSessionTask(session, fn) {
  const run = taskFences.get(session);
  return run ? run(fn) : Promise.reject(new BytePortError("ownership"));
}
function runByteSessionIo(session, fn) {
  const run = duplexFences.get(session);
  return run ? run(fn) : Promise.reject(new BytePortError("ownership"));
}
async function openByteSession(input, decoder, project, minimumChunkBytes, ErrorType) {
  const normalized = (e) => e instanceof ErrorType ? e : new ErrorType(e instanceof BytePortError ? e.code : "transport");
  const integer = (n, min, max) => {
    if (!Number.isSafeInteger(n) || n < min || n > max)
      throw new ErrorType("input");
    return n;
  };
  const options = { ...input }, source = createSource(options.source);
  const timeout = integer(options.timeoutMs ?? 15e3, 1, 3e5), closeTimeout = integer(options.closeTimeoutMs ?? 2e3, 1, 3e4), maxChunk = integer(
    options.maxChunkBytes ?? 65536,
    minimumChunkBytes,
    1048576
  );
  if (typeof options.openPort !== "function") throw new ErrorType("input");
  let port, closed = false, busy = false, terminal, closing;
  let pending = new Uint8Array(0), offset = 0, receipt = 0, index = 0;
  const life = new AbortController(), cancels = /* @__PURE__ */ new Set(), inFlight = /* @__PURE__ */ new Set();
  const check = () => {
    if (closed || options.signal?.aborted)
      throw terminal ?? new ErrorType(options.signal?.aborted ? "aborted" : "closed");
  };
  const track = (p) => {
    inFlight.add(p);
    void p.finally(() => inFlight.delete(p)).catch(() => {
    });
    return p;
  };
  function bound(fn) {
    return new Promise((resolve, reject) => {
      try {
        check();
      } catch (e) {
        reject(e);
        return;
      }
      let done = false;
      const finish = (error, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        cancels.delete(cancel);
        error ? reject(error) : resolve(value);
      };
      const cancel = (e) => finish(e), timer = setTimeout(() => {
        const e = new ErrorType("deadline");
        terminal = e;
        finish(e);
        void close();
      }, timeout);
      cancels.add(cancel);
      Promise.resolve().then(() => {
        check();
        return fn();
      }).then(
        (value) => finish(void 0, value),
        (error) => finish(normalized(error))
      );
    });
  }
  async function release(candidate) {
    return new Promise((resolve) => {
      let done = false;
      const finish = (clean) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (clean) leases.delete(candidate);
        resolve(clean);
      };
      const timer = setTimeout(() => finish(false), closeTimeout);
      Promise.allSettled([
        Promise.resolve().then(() => candidate.close()),
        Promise.resolve(candidate.ready)
      ]).then(
        ([result]) => finish(
          result.status === "fulfilled" && result.value?.forced === false && candidate.closed === true
        )
      ).catch(() => finish(false));
    });
  }
  function close() {
    if (closing) return closing;
    closed = true;
    options.signal?.removeEventListener("abort", aborted);
    const partialBytes = pending.length - offset + decoder.stats().pendingBytes;
    try {
      decoder.close?.();
    } catch {
      terminal ??= new ErrorType("transport");
    }
    pending = new Uint8Array(0);
    offset = 0;
    for (const cancel of [...cancels])
      cancel(terminal ?? new ErrorType("closed"));
    life.abort();
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (forced) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(
          Object.freeze({
            forced,
            portClosed: port?.closed ?? false,
            partialBytes,
            nativeAcquisitionStopped: false
          })
        );
      };
      const timer = setTimeout(() => finish(true), closeTimeout);
      if (!port) {
        finish(true);
        return;
      }
      const candidate = port;
      Promise.resolve().then(async () => {
        const result = await candidate.close();
        await Promise.allSettled([...inFlight]);
        const clean = result?.forced === false && candidate.closed === true;
        if (clean && !done) leases.delete(candidate);
        return clean;
      }).then(
        (clean) => finish(!clean),
        () => finish(true)
      );
    });
    return closing;
  }
  const aborted = () => {
    terminal = new ErrorType("aborted");
    void close();
  };
  options.signal?.addEventListener("abort", aborted, { once: true });
  try {
    await bound(async () => {
      const candidate = await options.openPort(life.signal);
      if (!candidate || candidate.closed || leases.has(candidate) || typeof candidate.read !== "function" || typeof candidate.close !== "function" || !candidate.ready || typeof candidate.ready.then !== "function")
        throw new ErrorType("ownership");
      leases.add(candidate);
      void Promise.resolve(candidate.ready).catch(() => {
      });
      if (closed) {
        void release(candidate).catch(() => {
        });
        throw terminal ?? new ErrorType("closed");
      }
      port = candidate;
      await track(candidate.ready);
      check();
    });
  } catch (e) {
    terminal = normalized(e);
    const closeResult = await close();
    if (Object.isExtensible(terminal) && !Object.getOwnPropertyDescriptor(terminal, "closeResult"))
      Object.defineProperty(terminal, "closeResult", { value: closeResult });
    throw terminal;
  }
  const session = Object.freeze({
    get closed() {
      return closed;
    },
    close,
    stats: decoder.stats,
    async read() {
      check();
      if (busy) throw new ErrorType("busy");
      busy = true;
      const until = performance.now() + timeout;
      let reads = 0;
      try {
        return await bound(async () => {
          for (; ; ) {
            check();
            if (performance.now() >= until) throw new ErrorType("deadline");
            if (offset === pending.length) {
              if (++reads % 128 === 0) {
                await new Promise((resolve) => setTimeout(resolve, 0));
                check();
              }
              const part = await track(
                Promise.resolve().then(() => {
                  check();
                  return port.read();
                })
              );
              check();
              if (!part || !(part.bytes instanceof Uint8Array) || !(part.bytes.buffer instanceof ArrayBuffer) || !part.bytes.length || part.bytes.length > maxChunk || !Number.isFinite(part.receivedTimeMs))
                throw new ErrorType("capacity");
              pending = Uint8Array.from(part.bytes);
              offset = 0;
              receipt = part.receivedTimeMs;
            }
            let value;
            const consumed = decoder.feed(pending.subarray(offset), (p) => {
              value = p;
              return false;
            });
            offset += consumed;
            if (value !== void 0)
              return project(value, {
                source,
                receivedTimeMs: receipt,
                receivedPacketIndex: index++,
                diagnostics: decoder.stats()
              });
          }
        });
      } catch (e) {
        const error = normalized(e);
        terminal = error;
        await close();
        throw error;
      } finally {
        busy = false;
      }
    }
  });
  duplexFences.set(session, (fn) => {
    if (typeof fn !== "function") return Promise.reject(new ErrorType("input"));
    return bound(
      () => track(
        Promise.resolve().then(() => {
          check();
          return fn();
        })
      )
    );
  });
  taskFences.set(session, (fn) => {
    if (typeof fn !== "function") return Promise.reject(new ErrorType("input"));
    return bound(fn);
  });
  return session;
}
export {
  openByteSession,
  runByteSessionIo,
  runByteSessionTask
};
