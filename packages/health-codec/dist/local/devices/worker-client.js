// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/local/devices/worker-client.ts
import { getDeviceProfile } from "./profiles.js";
async function createDeviceDecodeWorker(options) {
  getDeviceProfile(options.profile);
  const max = options.maxInFlight ?? 4, timeout = options.timeoutMs ?? 1e4;
  if (!Number.isInteger(max) || max < 1 || max > 64 || !Number.isInteger(timeout) || timeout < 1 || timeout > 6e4) throw new RangeError("Invalid worker bounds");
  const worker = options.workerFactory?.() ?? new Worker(new URL("../../workers/device-browser.js", import.meta.url), { type: "module" });
  let closed = false, nextId = 0;
  const pending = /* @__PURE__ */ new Map();
  let serialListener;
  function shutdown(error = new Error("Device worker closed")) {
    if (closed) return;
    closed = true;
    worker.removeEventListener("message", message);
    worker.removeEventListener("error", failed);
    worker.removeEventListener("messageerror", failed);
    worker.terminate();
    for (const p of pending.values()) {
      clearTimeout(p.timer);
      p.reject(error);
    }
    pending.clear();
  }
  function fatal(error) {
    try {
      options.onError?.(error);
    } finally {
      shutdown(error);
    }
  }
  const failed = () => fatal(new Error("Device worker failed"));
  const message = (event) => {
    const data = event.data;
    if (data.type === "packets" || data.type === "end") {
      serialListener?.(data);
      return;
    }
    const item = pending.get(data.id);
    if (!item) {
      if (data.type === "error") fatal(new Error(data.error));
      return;
    }
    pending.delete(data.id);
    clearTimeout(item.timer);
    if (data.type === "error") item.reject(new Error(data.error));
    else item.resolve(data);
  };
  worker.addEventListener("message", message);
  worker.addEventListener("error", failed);
  worker.addEventListener("messageerror", failed);
  function request(type, payload = {}, transfer = []) {
    if (closed) return Promise.reject(new Error("Device worker closed"));
    if (pending.size >= max) return Promise.reject(new Error("Device worker queue is full"));
    const id = nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => fatal(new Error("Device worker operation timed out")), timeout);
      pending.set(id, { resolve, reject, timer });
      try {
        worker.postMessage({ type, id, ...payload }, transfer);
      } catch (e) {
        clearTimeout(timer);
        pending.delete(id);
        reject(e);
      }
    });
  }
  try {
    await request("init", { profile: options.profile, streams: options.streams, settings: options.settings, environment: options.environment });
  } catch (e) {
    shutdown();
    throw e;
  }
  return {
    get closed() {
      return closed;
    },
    async decode(stream, input) {
      if (input.length > 65536 || !options.streams.includes(stream)) throw new RangeError("Invalid worker input/stream");
      const bytes = input.slice();
      return (await request("decode", { stream, bytes }, [bytes.buffer])).packets;
    },
    /** Used by connectDeviceSerial; serial reads stay in this worker. */
    async openSerial(info, listener) {
      serialListener = listener;
      await request("serial-open", info);
    },
    acknowledge() {
      if (!closed) worker.postMessage({ type: "ack" });
    },
    async write(input) {
      if (input.length > 65536) throw new RangeError("Command exceeds limit");
      const bytes = input.slice();
      await request("write", { bytes }, [bytes.buffer]);
    },
    async close() {
      if (closed) return;
      try {
        await request("close");
      } finally {
        shutdown();
      }
    }
  };
}
async function connectDeviceSerial(options) {
  const profile = getDeviceProfile(options.profile);
  if (!profile.serial || typeof options.onReading !== "function") throw new TypeError("Serial profile and onReading are required");
  createSource({ ...options, deviceId: "pending", transport: "web-serial-worker" });
  if (options.signal?.aborted) throw new DOMException("Serial connection aborted", "AbortError");
  const serial = options.serial ?? (typeof navigator === "undefined" ? void 0 : navigator.serial);
  if (!options.port && !serial) throw new Error("Web Serial is unavailable");
  const port = options.port ?? await serial.requestPort(options.request ? structuredClone(options.request) : void 0), info = port.getInfo();
  if (info.bluetoothServiceClassId === void 0 && (info.usbVendorId === void 0 || info.usbProductId === void 0)) throw new Error("Worker selection requires explicit USB identifiers or a paired RFCOMM service ID");
  const source = createSource({ ...options, deviceId: info.bluetoothServiceClassId ? `rfcomm:${info.bluetoothServiceClassId}` : `usb:${info.usbVendorId}:${info.usbProductId}`, transport: "web-serial-worker" });
  let closed = false, worker, sequence = 0, closing;
  const report = (error) => {
    try {
      options.onError?.(error);
    } catch {
    }
  };
  const aborted = () => {
    void close("aborted").catch(report);
  };
  function close(reason = "requested") {
    if (closing) return closing;
    closed = true;
    options.signal?.removeEventListener("abort", aborted);
    closing = Promise.resolve().then(async () => {
      try {
        await worker?.close();
      } finally {
        options.onDisconnect?.(reason);
      }
    });
    return closing;
  }
  options.signal?.addEventListener("abort", aborted, { once: true });
  try {
    worker = await createDeviceDecodeWorker({ ...options, streams: ["serial"], onError(error) {
      report(error);
      void close("error").catch(report);
    } });
    if (closed || options.signal?.aborted) {
      await worker.close();
      throw new DOMException("Serial connection aborted", "AbortError");
    }
    await worker.openSerial({ usbVendorId: info.usbVendorId, usbProductId: info.usbProductId, bluetoothServiceClassId: info.bluetoothServiceClassId, baudRate: options.baudRate }, async (message) => {
      if (closed) return;
      try {
        for (const p of message.packets) {
          if (closed) break;
          await options.onReading({ source, profileId: profile.id, stream: "serial", sequence: sequence++, receivedTimeMs: message.receivedTimeMs ?? Date.now(), packet: p });
        }
        if (message.type === "end") await close("end");
        else worker?.acknowledge();
      } catch (e) {
        report(e);
        await close("error").catch(report);
      }
    });
    return {
      source,
      get closed() {
        return closed;
      },
      write: (bytes) => worker.write(bytes),
      async start() {
        if (!profile.commands?.start) throw new Error("No declared serial start command");
        await worker.write(profile.commands.start);
      },
      async stop() {
        if (!profile.commands?.stop) throw new Error("No declared stop command");
        await worker.write(profile.commands.stop);
      },
      close: () => close()
    };
  } catch (e) {
    await close("error").catch(report);
    throw e;
  }
}
export {
  connectDeviceSerial,
  createDeviceDecodeWorker
};
