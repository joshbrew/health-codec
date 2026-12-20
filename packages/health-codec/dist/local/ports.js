// src/local/ports.ts
var BytePortError = class extends Error {
  constructor(code) {
    super(`Local byte transport: ${code}`);
    this.code = code;
    this.name = "BytePortError";
  }
  code;
};
var integer = (value, min, max) => {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new BytePortError("input");
  return value;
};
var ownership = /* @__PURE__ */ new WeakSet();
function ownedBytes(input, max) {
  if (!(input instanceof Uint8Array) || input.byteLength > max || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer) throw new BytePortError("input");
  return new Uint8Array(input);
}
function lifetime(device, options, onClose) {
  options = { ...options };
  const timeout = integer(options.timeoutMs ?? 3e4, 1, 3e5), closeTimeout = integer(options.closeTimeoutMs ?? 2e3, 1, 3e4), maxPacketBytes = integer(options.maxPacketBytes ?? 65536, 1, 16 * 1024 ** 2);
  if (!device || typeof device.open !== "function" || typeof device.close !== "function") throw new BytePortError("input");
  if (options.signal?.aborted) throw new BytePortError("aborted");
  if (device.opened || ownership.has(device)) throw new BytePortError("ownership");
  ownership.add(device);
  let closed = false, reason, closing, opening, stop;
  const pending = /* @__PURE__ */ new Set();
  const cancelCalls = /* @__PURE__ */ new Set();
  const track = (promise) => {
    pending.add(promise);
    void promise.finally(() => pending.delete(promise)).catch(() => {
    });
    return promise;
  };
  function close(error = new BytePortError("closed")) {
    if (closing) return closing;
    let finishClose;
    closing = new Promise((resolve) => {
      finishClose = resolve;
    });
    closed = true;
    reason = error;
    options.signal?.removeEventListener("abort", aborted);
    for (const cancel of [...cancelCalls]) cancel(error);
    try {
      onClose();
    } catch {
    }
    stop = Promise.resolve().then(() => device.close()).catch(() => {
    });
    const settled = (async () => {
      await opening.catch(() => {
      });
      await Promise.allSettled([...pending]);
      await stop;
      try {
        if (device.opened) await device.close();
        if (device.opened) return false;
      } catch {
        return false;
      }
      ownership.delete(device);
      return true;
    })();
    const timer = setTimeout(() => finishClose({ forced: true }), closeTimeout);
    void settled.then((ok) => {
      clearTimeout(timer);
      finishClose({ forced: !ok });
    });
    return closing;
  }
  const aborted = () => {
    void close(new BytePortError("aborted"));
  };
  options.signal?.addEventListener("abort", aborted, { once: true });
  opening = track(Promise.resolve().then(() => {
    if (closed) throw reason;
    return device.open();
  }));
  async function call(operation, signal, deadlineMs = timeout) {
    if (closed) throw reason;
    if (signal?.aborted) {
      void close(new BytePortError("aborted"));
      throw new BytePortError("aborted");
    }
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = (error, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
        cancelCalls.delete(cancel);
        if (error) reject(error);
        else resolve(value);
      };
      const cancel = (error) => finish(error);
      cancelCalls.add(cancel);
      const abort = () => {
        const error = new BytePortError("aborted");
        void close(error);
        finish(error);
      };
      const timer = deadlineMs === null ? void 0 : setTimeout(() => {
        const error = new BytePortError("deadline");
        void close(error);
        finish(error);
      }, deadlineMs);
      signal?.addEventListener("abort", abort, { once: true });
      if (signal?.aborted) {
        abort();
        return;
      }
      track(Promise.resolve().then(() => {
        if (closed) throw reason;
        return operation();
      })).then((value) => finish(closed ? reason : void 0, value), (failure) => {
        const error = closed ? reason : failure instanceof BytePortError ? failure : new BytePortError("transport");
        void close(error);
        finish(error);
      });
    });
  }
  const ready = call(() => opening);
  void ready.catch(() => {
  });
  return { get closed() {
    return closed;
  }, get reason() {
    return reason ?? new BytePortError("closed");
  }, ready, call, close, maxPacketBytes };
}
function openHidPort(device, options = {}) {
  options = { ...options };
  const maxReports = integer(options.maxQueuedReports ?? 64, 1, 4096), maxBytes = integer(options.maxQueuedBytes ?? 1024 ** 2, 1, 64 * 1024 ** 2);
  const readTimeout = options.readTimeoutMs === null ? null : options.readTimeoutMs === void 0 ? options.timeoutMs ?? 3e4 : integer(options.readTimeoutMs, 1, 3e5);
  const ring = new Array(maxReports);
  let head = 0, size = 0, queuedBytes = 0, reading = false, writing = false, pending;
  const state = lifetime(device, options, () => {
    device.removeEventListener("inputreport", listener);
    ring.fill(void 0);
    size = queuedBytes = 0;
    pending?.reject(state.reason);
    pending = void 0;
    if (state.reason.code !== "closed") try {
      options.onError?.(state.reason);
    } catch {
    }
  });
  const listener = (event) => {
    if (state.closed) return;
    try {
      const report = event;
      integer(report.reportId, 0, 255);
      if (!(report.data instanceof DataView) || report.data.byteLength > state.maxPacketBytes) throw new BytePortError("capacity");
      const bytes = new Uint8Array(new Uint8Array(report.data.buffer, report.data.byteOffset, report.data.byteLength)), packet = { transport: "hid", bytes, reportId: report.reportId, receivedTimeMs: Date.now() };
      if (pending) {
        const request = pending;
        pending = void 0;
        request.resolve(packet);
        return;
      }
      if (size >= maxReports || queuedBytes + bytes.length > maxBytes) throw new BytePortError("capacity");
      ring[(head + size) % maxReports] = packet;
      size++;
      queuedBytes += bytes.length;
    } catch (error) {
      void state.close(error instanceof BytePortError ? error : new BytePortError("transport"));
    }
  };
  try {
    device.addEventListener("inputreport", listener);
  } catch {
    void state.close(new BytePortError("transport"));
    throw new BytePortError("transport");
  }
  return {
    get closed() {
      return state.closed;
    },
    get error() {
      return state.closed ? state.reason : void 0;
    },
    ready: state.ready,
    close: () => state.close(),
    async read({ signal } = {}) {
      if (reading) throw new BytePortError("busy");
      if (state.closed) throw state.reason;
      reading = true;
      try {
        return await state.call(async () => {
          await state.ready;
          if (state.closed) throw state.reason;
          if (size) {
            const packet = ring[head];
            ring[head] = void 0;
            head = (head + 1) % maxReports;
            size--;
            queuedBytes -= packet.bytes.length;
            return packet;
          }
          return new Promise((resolve, reject) => {
            pending = { resolve, reject };
          });
        }, signal, readTimeout);
      } finally {
        reading = false;
      }
    },
    async write(bytes, { reportId, signal }) {
      integer(reportId, 0, 255);
      const snapshot = ownedBytes(bytes, state.maxPacketBytes);
      if (writing) throw new BytePortError("busy");
      writing = true;
      try {
        await state.call(async () => {
          await state.ready;
          if (state.closed) throw state.reason;
          await device.sendReport(reportId, snapshot);
        }, signal);
      } finally {
        writing = false;
      }
    },
    async writeFeature(bytes, { reportId, signal }) {
      integer(reportId, 0, 255);
      if (!device.sendFeatureReport) throw new BytePortError("input");
      const snapshot = ownedBytes(bytes, state.maxPacketBytes);
      if (writing) throw new BytePortError("busy");
      writing = true;
      try {
        await state.call(async () => {
          await state.ready;
          if (state.closed) throw state.reason;
          await device.sendFeatureReport(reportId, snapshot);
        }, signal);
      } finally {
        writing = false;
      }
    },
    async readFeature(reportId, { signal } = {}) {
      integer(reportId, 0, 255);
      if (!device.receiveFeatureReport) throw new BytePortError("input");
      if (writing) throw new BytePortError("busy");
      writing = true;
      try {
        return await state.call(async () => {
          await state.ready;
          if (state.closed) throw state.reason;
          const view = await device.receiveFeatureReport(reportId);
          if (!(view instanceof DataView) || view.byteLength > state.maxPacketBytes) throw new BytePortError("capacity");
          return new Uint8Array(new Uint8Array(view.buffer, view.byteOffset, view.byteLength));
        }, signal);
      } finally {
        writing = false;
      }
    }
  };
}
function openUsbPort(device, options) {
  options = { ...options };
  integer(options.interfaceNumber, 0, 255);
  integer(options.inputEndpoint, 1, 15);
  integer(options.readLength, 1, options.maxPacketBytes ?? 65536);
  if (options.outputEndpoint !== void 0) integer(options.outputEndpoint, 1, 15);
  if (options.configurationValue !== void 0) integer(options.configurationValue, 1, 255);
  if (options.alternateSetting !== void 0) integer(options.alternateSetting, 0, 255);
  const state = lifetime(device, options, () => {
  });
  let reading = false, writing = false;
  const ready = state.call(async () => {
    await state.ready;
    if (state.closed) throw state.reason;
    if (options.configurationValue !== void 0 && device.configuration?.configurationValue !== options.configurationValue) await device.selectConfiguration(options.configurationValue);
    if (state.closed) throw state.reason;
    if (!device.configuration) throw new BytePortError("input");
    await device.claimInterface(options.interfaceNumber);
    if (state.closed) throw state.reason;
    if (options.alternateSetting !== void 0) await device.selectAlternateInterface(options.interfaceNumber, options.alternateSetting);
  });
  void ready.catch(() => {
  });
  return {
    get closed() {
      return state.closed;
    },
    ready,
    close: () => state.close(),
    async read({ signal } = {}) {
      if (reading) throw new BytePortError("busy");
      if (state.closed) throw state.reason;
      reading = true;
      try {
        return await state.call(async () => {
          await ready;
          if (state.closed) throw state.reason;
          const result = await device.transferIn(options.inputEndpoint, options.readLength);
          if (result.status !== "ok" || !(result.data instanceof DataView) || result.data.byteLength > options.readLength) throw new BytePortError("transport");
          return { transport: "usb", bytes: new Uint8Array(new Uint8Array(result.data.buffer, result.data.byteOffset, result.data.byteLength)), receivedTimeMs: Date.now() };
        }, signal);
      } finally {
        reading = false;
      }
    },
    async write(bytes, { signal } = {}) {
      if (options.outputEndpoint === void 0) throw new BytePortError("input");
      const snapshot = ownedBytes(bytes, state.maxPacketBytes);
      if (writing) throw new BytePortError("busy");
      writing = true;
      try {
        await state.call(async () => {
          await ready;
          if (state.closed) throw state.reason;
          const result = await device.transferOut(options.outputEndpoint, snapshot);
          if (result.status !== "ok" || result.bytesWritten !== snapshot.length) throw new BytePortError("transport");
        }, signal);
      } finally {
        writing = false;
      }
    }
  };
}
export {
  BytePortError,
  openHidPort,
  openUsbPort
};
