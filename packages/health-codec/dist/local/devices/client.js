// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/local/devices/client.ts
import { getDeviceProfile } from "./profiles.js";
import { createDeviceStream } from "./stream.js";
var owners = /* @__PURE__ */ new Map();
async function connectDeviceBle(options) {
  const profile = typeof options.profile === "string" ? getDeviceProfile(options.profile) : options.profile;
  if (!profile.ble || !options.streams.length || options.streams.length > 16 || new Set(options.streams).size !== options.streams.length || typeof options.onReading !== "function") throw new TypeError("BLE profile, unique stream subset and onReading required");
  const decoders = new Map(options.streams.map((key) => {
    if (!profile.ble.streams[key]) throw new TypeError(`Unknown stream: ${key}`);
    return [key, createDeviceStream({ profile, stream: key, settings: options.settings })];
  }));
  const routing = createSource({ ...options, deviceId: "pending", transport: options.transport ?? options.bluetooth?.transport ?? options.device?.transport ?? "web-bluetooth" });
  const timeout = options.operationTimeoutMs ?? 1e4, maxPending = options.maxPendingReadings ?? 16;
  if (!Number.isInteger(timeout) || timeout < 1 || timeout > 6e4 || !Number.isInteger(maxPending) || maxPending < 1 || maxPending > 256) throw new RangeError("Invalid connection limits");
  const bluetooth = options.bluetooth ?? (typeof navigator === "undefined" ? void 0 : navigator.bluetooth);
  if (!options.device && (!bluetooth || !options.bluetooth && !globalThis.isSecureContext)) throw new Error("Use secure Web Bluetooth or an injected native BLE adapter");
  const abortError = () => new DOMException("Device connection closed", "AbortError");
  let device, source, closed = false, owned = false, busy = false, closing;
  let sequence = 0, writeBusy = false;
  const queue = [], subscriptions = [];
  const waits = /* @__PURE__ */ new Set();
  const nativePending = /* @__PURE__ */ new Set();
  const report = (error) => {
    try {
      options.onError?.(error);
    } catch {
    }
  };
  function check() {
    if (closed || options.signal?.aborted) throw abortError();
  }
  function releaseOwner() {
    if (!closed || nativePending.size || !device || owners.get(device.id) !== decoders) return;
    try {
      if (owned && device.gatt?.connected) device.gatt.disconnect();
    } catch (error) {
      report(error);
    }
    owners.delete(device.id);
  }
  function bounded(promise) {
    nativePending.add(promise);
    const settled = () => {
      nativePending.delete(promise);
      releaseOwner();
    };
    void promise.then(settled, settled);
    return new Promise((resolve, reject) => {
      const fail = (e) => {
        clearTimeout(timer);
        waits.delete(fail);
        reject(e);
      };
      const timer = setTimeout(() => {
        const e = new Error("Device operation timed out");
        fail(e);
        void close("error");
      }, timeout);
      waits.add(fail);
      promise.then((value) => {
        clearTimeout(timer);
        waits.delete(fail);
        resolve(value);
      }, fail);
      if (closed) fail(abortError());
    });
  }
  async function close(reason = "requested") {
    if (closing) return closing;
    if (closed) return;
    closed = true;
    options.signal?.removeEventListener("abort", aborted);
    device?.removeEventListener("gattserverdisconnected", disconnected);
    for (const { characteristic, listener } of subscriptions) characteristic.removeEventListener("characteristicvaluechanged", listener);
    queue.length = 0;
    for (const fail of [...waits]) fail(abortError());
    closing = (async () => {
      try {
        if (owned && device?.gatt?.connected) device.gatt.disconnect();
      } catch (e) {
        report(e);
      } finally {
        releaseOwner();
        decoders.forEach((d) => d.reset());
      }
      try {
        options.onDisconnect?.(reason);
      } catch (e) {
        report(e);
      }
    })();
    return closing;
  }
  function aborted() {
    void close("aborted");
  }
  function disconnected() {
    void close("device");
  }
  async function drain() {
    if (busy) return;
    busy = true;
    try {
      while (!closed && queue.length) {
        const item = queue.shift(), decoded = [];
        if (options.decode) decoded.push(...await options.decode(item.key, item.data));
        else decoders.get(item.key).push(item.data, (p) => decoded.push(p));
        for (const p of decoded) {
          check();
          await options.onReading({ source, profileId: profile.id, stream: item.key, sequence: sequence++, receivedTimeMs: item.time, packet: p });
        }
      }
    } catch (e) {
      if (!closed) {
        report(e);
        await close("error");
      }
    } finally {
      busy = false;
    }
  }
  options.signal?.addEventListener("abort", aborted, { once: true });
  try {
    check();
    const services = [.../* @__PURE__ */ new Set([...options.streams.map((s) => profile.ble.streams[s].service), ...profile.ble.write ? [profile.ble.write.service] : [], ...Object.values(profile.reads ?? {}).map((r) => r.service)])];
    device = options.device ?? await bluetooth.requestDevice({ filters: [profile.ble.namePrefix ? { namePrefix: profile.ble.namePrefix } : { services: [services[0]] }], optionalServices: services });
    check();
    if (!device.gatt || !device.id || device.gatt.connected || owners.has(device.id)) throw new Error("GATT missing or device already owned");
    owners.set(device.id, decoders);
    owned = true;
    device.addEventListener("gattserverdisconnected", disconnected);
    const connecting = device.gatt.connect();
    const gatt = await bounded(connecting);
    check();
    source = createSource({ ...routing, deviceId: device.id });
    for (const key of options.streams) {
      const spec = profile.ble.streams[key], service = await bounded(gatt.getPrimaryService(spec.service));
      check();
      const characteristic = await bounded(service.getCharacteristic(spec.characteristic));
      check();
      const listener = () => {
        if (closed || !characteristic.value) return;
        const v = characteristic.value;
        if (v.byteLength > 65536 || queue.length >= maxPending) {
          report(new Error("Device acquisition queue/byte limit exceeded"));
          void close("error");
          return;
        }
        queue.push({ key, data: new Uint8Array(v.buffer, v.byteOffset, v.byteLength).slice(), time: (options.clock ?? Date.now)() });
        void drain();
      };
      characteristic.addEventListener("characteristicvaluechanged", listener);
      subscriptions.push({ characteristic, listener });
      const starting = characteristic.startNotifications();
      await bounded(starting);
      check();
    }
    async function write(value) {
      check();
      if (writeBusy) throw new Error("Await the previous device command");
      if (!profile.ble.write || value.length > 65536) throw new RangeError("Profile is not writable or command too large");
      writeBusy = true;
      try {
        const spec = profile.ble.write, service = await bounded(device.gatt.getPrimaryService(spec.service));
        check();
        const characteristic = await bounded(service.getCharacteristic(spec.characteristic));
        check();
        const data = value.slice(), chunk = spec.chunkBytes ?? data.length;
        for (let at = 0; at < data.length; at += chunk) {
          check();
          const bytes = data.subarray(at, at + chunk);
          await bounded(spec.chunkBytes && characteristic.properties?.writeWithoutResponse && characteristic.writeValueWithoutResponse ? characteristic.writeValueWithoutResponse(bytes) : characteristic.writeValueWithResponse(bytes));
        }
      } finally {
        writeBusy = false;
      }
    }
    return {
      source,
      profileId: profile.id,
      deviceName: device.name,
      get closed() {
        return closed;
      },
      write,
      /** Explicit identity, firmware or proprietary status read; no speculative reads during setup. */
      async read(serviceUuid, characteristicUuid) {
        check();
        if (writeBusy) throw new Error("Await the previous device command/read");
        writeBusy = true;
        try {
          const service = await bounded(device.gatt.getPrimaryService(serviceUuid));
          check();
          const characteristic = await bounded(service.getCharacteristic(characteristicUuid));
          check();
          const value = await bounded(characteristic.readValue());
          check();
          if (value.byteLength > 65536) throw new RangeError("Device status read exceeds limit");
          return new Uint8Array(value.buffer, value.byteOffset, value.byteLength).slice();
        } finally {
          writeBusy = false;
        }
      },
      async start() {
        const command = profile.commands?.startBle ?? profile.commands?.start;
        if (!command) throw new Error("No safe default start command; use explicit device commands");
        await write(command);
      },
      async stop() {
        if (!profile.commands?.stop) throw new Error("No declared stop command");
        await write(profile.commands.stop);
      },
      close: () => close()
    };
  } catch (e) {
    await close(options.signal?.aborted ? "aborted" : "error");
    throw e;
  }
}
export {
  connectDeviceBle
};
