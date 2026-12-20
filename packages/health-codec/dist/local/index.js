// src/local/heart-rate.ts
function decodeHeartRateMeasurement(data, timestamp = Date.now()) {
  if (!Number.isFinite(timestamp)) throw new RangeError("Invalid host receipt timestamp.");
  if (data.byteLength < 2) throw new RangeError("Truncated heart-rate measurement.");
  const flags = data.getUint8(0);
  let offset = flags & 1 ? 3 : 2;
  if (data.byteLength < offset) throw new RangeError("Truncated 16-bit heart rate.");
  const hr = flags & 1 ? data.getUint16(1, true) : data.getUint8(1);
  let energyExpendedKj;
  if (flags & 8) {
    if (data.byteLength < offset + 2) throw new RangeError("Truncated energy field.");
    energyExpendedKj = data.getUint16(offset, true);
    offset += 2;
  }
  const remaining = data.byteLength - offset;
  if (flags & 16) {
    if (remaining < 2 || remaining % 2) throw new RangeError("Invalid RR interval field.");
  } else if (remaining) {
    throw new RangeError("Unexpected bytes without an RR interval flag.");
  }
  const rrIntervalsMs = new Float64Array(flags & 16 ? remaining / 2 : 0);
  for (let i = 0; i < rrIntervalsMs.length; i++, offset += 2) {
    rrIntervalsMs[i] = data.getUint16(offset, true) * (1e3 / 1024);
  }
  return {
    hr,
    timestamp,
    rrIntervalsMs,
    sensorContact: flags & 4 ? flags & 2 ? "detected" : "not-detected" : "not-supported",
    energyExpendedKj
  };
}

// src/local/bluetooth-heart-rate.ts
function supportsWebBluetooth() {
  return typeof navigator !== "undefined" && Boolean(navigator.bluetooth) && globalThis.isSecureContext === true;
}
async function connectHeartRate(options) {
  if (!options.targetUserId?.trim() || !options.connectionId?.trim()) throw new TypeError("A target user and connection ID are required.");
  const targetUserId = options.targetUserId;
  const connectionId = options.connectionId;
  const shutdownTimeoutMs = options.shutdownTimeoutMs ?? 1e3;
  if (!Number.isFinite(shutdownTimeoutMs) || shutdownTimeoutMs < 1 || shutdownTimeoutMs > 5e3) throw new RangeError("Shutdown timeout must be between 1 and 5000 milliseconds.");
  if (typeof options.onMeasurement !== "function") throw new TypeError("An onMeasurement callback is required.");
  const { signal } = options;
  const abortError = () => new DOMException("Heart-rate connection cancelled.", "AbortError");
  if (signal?.aborted) throw abortError();
  const bluetooth = options.bluetooth || (typeof navigator !== "undefined" ? navigator.bluetooth : void 0);
  if (!options.device && !bluetooth) throw new Error("Web Bluetooth is unavailable. Use a compatible browser or native BLE bridge.");
  if (!options.device && !options.bluetooth && globalThis.isSecureContext !== true) throw new Error("Web Bluetooth requires a secure context.");
  let device;
  let characteristic;
  let source;
  let closed = false;
  let notificationsStarted = false;
  let connectedHere = false;
  let closePromise;
  let disconnectReported = false;
  const clock = options.clock || Date.now;
  const reportError = (error) => {
    try {
      options.onError?.(error);
    } catch {
    }
  };
  const reportDisconnect = (reason) => {
    if (disconnectReported) return;
    disconnectReported = true;
    try {
      options.onDisconnect?.(reason);
    } catch (error) {
      reportError(error);
    }
  };
  const onValue = () => {
    if (closed || !characteristic?.value) return;
    try {
      const reading = decodeHeartRateMeasurement(characteristic.value, clock());
      reading.source = source;
      options.onMeasurement(reading);
    } catch (error) {
      reportError(error);
    }
  };
  const detach = () => {
    characteristic?.removeEventListener("characteristicvaluechanged", onValue);
    device?.removeEventListener("gattserverdisconnected", onDeviceDisconnect);
    signal?.removeEventListener("abort", onAbort);
  };
  const release = async () => {
    detach();
    try {
      if (notificationsStarted && characteristic) {
        notificationsStarted = false;
        let timer;
        try {
          await Promise.race([
            characteristic.stopNotifications(),
            new Promise((_, reject) => {
              timer = setTimeout(() => reject(new Error("Notification shutdown timed out; disconnecting GATT.")), shutdownTimeoutMs);
            })
          ]);
        } finally {
          if (timer !== void 0) clearTimeout(timer);
        }
      }
    } catch (error) {
      reportError(error);
    } finally {
      if (connectedHere && device?.gatt?.connected) device.gatt.disconnect();
    }
  };
  const close = (reason) => {
    if (!closePromise) {
      closed = true;
      closePromise = release();
      reportDisconnect(reason);
    }
    return closePromise;
  };
  function onAbort() {
    void close("aborted");
    if (connectedHere && device?.gatt?.connected) device.gatt.disconnect();
  }
  function onDeviceDisconnect() {
    void close("device");
  }
  const assertOpen = () => {
    if (closed || signal?.aborted) throw abortError();
  };
  signal?.addEventListener("abort", onAbort, { once: true });
  try {
    device = options.device || await bluetooth.requestDevice({ filters: [{ services: ["heart_rate"] }] });
    assertOpen();
    if (!device.id || !device.gatt) throw new Error("The selected device has no accessible GATT server.");
    if (device.gatt.connected) throw new Error("The selected device is already connected. Close its existing session first.");
    source = Object.freeze({ transport: options.transport ?? device.transport ?? "web-bluetooth", service: "heart_rate", deviceId: device.id, connectionId, targetUserId });
    device.addEventListener("gattserverdisconnected", onDeviceDisconnect);
    connectedHere = true;
    const server = await device.gatt.connect();
    assertOpen();
    const service = await server.getPrimaryService("heart_rate");
    assertOpen();
    characteristic = await service.getCharacteristic("heart_rate_measurement");
    assertOpen();
    characteristic.addEventListener("characteristicvaluechanged", onValue);
    await characteristic.startNotifications();
    notificationsStarted = true;
    assertOpen();
    return { source, deviceName: device.name, get closed() {
      return closed;
    }, close: () => close("requested") };
  } catch (error) {
    closed = true;
    await release();
    throw error;
  }
}
export {
  connectHeartRate,
  decodeHeartRateMeasurement,
  supportsWebBluetooth
};
