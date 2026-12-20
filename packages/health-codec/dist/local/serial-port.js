// src/transports/serial/byte-port.ts
import { BytePortError } from "./ports.js";
var leases = /* @__PURE__ */ new WeakSet();
function openSerialBytePort(native, options) {
  options = { ...options };
  const timeout = options.timeoutMs ?? 15e3, closeTimeout = options.closeTimeoutMs ?? 2e3;
  const dataBits = options.dataBits === void 0 ? 8 : options.dataBits, stopBits = options.stopBits === void 0 ? 1 : options.stopBits, parity = options.parity === void 0 ? "none" : options.parity, flowControl = options.flowControl === void 0 ? "none" : options.flowControl;
  if (![7, 8].includes(dataBits) || ![1, 2].includes(stopBits) || !["none", "even", "odd"].includes(parity) || !["none", "hardware"].includes(flowControl)) throw new BytePortError("input");
  if (!Number.isSafeInteger(options.baudRate) || options.baudRate < 1 || options.baudRate > 4e6 || !Number.isInteger(timeout) || timeout < 1 || timeout > 3e5 || !Number.isInteger(closeTimeout) || closeTimeout < 1 || closeTimeout > 3e4) throw new BytePortError("input");
  if (!native || typeof native.open !== "function" || typeof native.close !== "function" || leases.has(native) || native.readable || native.writable) throw new BytePortError("ownership");
  if (options.signal?.aborted) throw new BytePortError("aborted");
  leases.add(native);
  let closed = false, opened = false, reading = false, writing = false, closing;
  let reader, writer;
  const pending = /* @__PURE__ */ new Set(), cancels = /* @__PURE__ */ new Set();
  const track = (promise) => {
    pending.add(promise);
    void promise.finally(() => pending.delete(promise)).catch(() => {
    });
    return promise;
  };
  const opening = track(Promise.resolve().then(async () => {
    if (closed) throw new BytePortError("closed");
    await native.open({ baudRate: options.baudRate, dataBits, stopBits, parity, flowControl });
    opened = true;
    if (closed) throw new BytePortError("closed");
    if (!native.readable || !native.writable) throw new BytePortError("transport");
    reader = native.readable.getReader();
    writer = native.writable.getWriter();
  }));
  function close() {
    if (closing) return closing;
    closed = true;
    options.signal?.removeEventListener("abort", aborted);
    for (const cancel of [...cancels]) cancel(new BytePortError(options.signal?.aborted ? "aborted" : "closed"));
    const cancelRead = reader?.cancel().catch(() => {
    }), cancelWrite = writer?.abort().catch(() => {
    });
    const settled = (async () => {
      await opening.catch(() => {
      });
      await Promise.allSettled([cancelRead, cancelWrite, ...pending]);
      try {
        reader?.releaseLock();
        writer?.releaseLock();
        if (opened || native.readable || native.writable) await native.close();
      } catch {
        return false;
      }
      if (native.readable || native.writable) return false;
      leases.delete(native);
      return true;
    })();
    closing = new Promise((resolve) => {
      const timer = setTimeout(() => resolve({ forced: true }), closeTimeout);
      void settled.then((ok) => {
        clearTimeout(timer);
        resolve({ forced: !ok });
      });
    });
    return closing;
  }
  const aborted = () => {
    void close();
  };
  options.signal?.addEventListener("abort", aborted, { once: true });
  const bounded = (fn) => new Promise((resolve, reject) => {
    if (closed) {
      reject(new BytePortError("closed"));
      return;
    }
    let done = false;
    const finish = (error, result) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cancels.delete(cancel);
      if (error) reject(error);
      else resolve(result);
    };
    const cancel = (error) => finish(error);
    cancels.add(cancel);
    const timer = setTimeout(() => {
      finish(new BytePortError("deadline"));
      void close();
    }, timeout);
    track(Promise.resolve().then(fn)).then((value) => finish(void 0, value), (error) => {
      finish(error instanceof BytePortError ? error : new BytePortError("transport"));
      void close();
    });
  });
  const ready = bounded(() => opening);
  void ready.catch(() => {
  });
  return Object.freeze({
    ready,
    get closed() {
      return closed;
    },
    close,
    async read() {
      if (reading) throw new BytePortError("busy");
      reading = true;
      try {
        return await bounded(async () => {
          await ready;
          if (closed) throw new BytePortError("closed");
          const part = await reader.read();
          if (part.done) throw new BytePortError("closed");
          const bytes = part.value;
          if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || !bytes.length || bytes.length > 65536) throw new BytePortError("capacity");
          const receivedTimeMs = (options.clock ?? Date.now)();
          if (!Number.isFinite(receivedTimeMs)) throw new BytePortError("input");
          return { bytes: Uint8Array.from(bytes), receivedTimeMs };
        });
      } finally {
        reading = false;
      }
    },
    async write(input) {
      if (writing) throw new BytePortError("busy");
      if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer) || input.length < 1 || input.length > 65536) throw new BytePortError("input");
      const bytes = Uint8Array.from(input);
      writing = true;
      try {
        await bounded(async () => {
          await ready;
          if (closed) throw new BytePortError("closed");
          await writer.write(bytes);
        });
      } finally {
        writing = false;
      }
    }
  });
}
export {
  openSerialBytePort
};
