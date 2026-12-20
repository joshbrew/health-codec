// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/local/standard/values.ts
var specialDecimals = { 2047: "nan", 2048: "not-at-resolution", 2046: "positive-infinity", 2050: "negative-infinity", 2049: "reserved" };
function decodeSfloat16(raw) {
  if (!Number.isInteger(raw) || raw < 0 || raw > 65535) throw new RangeError("SFLOAT requires an unsigned 16-bit word");
  const mantissa = raw & 4095;
  const status = specialDecimals[mantissa];
  if (status) return { raw, value: null, status };
  const exponent = raw >> 12;
  return { raw, value: (mantissa & 2048 ? mantissa - 4096 : mantissa) * 10 ** (exponent & 8 ? exponent - 16 : exponent), status: "valid" };
}
var Reader = class {
  constructor(data) {
    this.data = data;
    if (!(data instanceof DataView) || data.byteLength > 512) throw new RangeError("Expected a GATT DataView of at most 512 bytes");
  }
  data;
  offset = 0;
  take(bytes) {
    const at = this.offset;
    if (at + bytes > this.data.byteLength) throw new RangeError("Truncated standard BLE packet");
    this.offset += bytes;
    return at;
  }
  u8() {
    return this.data.getUint8(this.take(1));
  }
  u16() {
    return this.data.getUint16(this.take(2), true);
  }
  i16() {
    return this.data.getInt16(this.take(2), true);
  }
  u24() {
    const at = this.take(3);
    return this.data.getUint16(at, true) + this.data.getUint8(at + 2) * 65536;
  }
  u32() {
    return this.data.getUint32(this.take(4), true);
  }
  sf() {
    return decodeSfloat16(this.u16());
  }
  end() {
    if (this.offset !== this.data.byteLength) throw new RangeError("Unexpected trailing standard BLE data");
  }
  date() {
    const year = this.u16(), month = this.u8(), day = this.u8(), hours = this.u8(), minutes = this.u8(), seconds = this.u8();
    if (year !== 0 && (year < 1582 || year > 9999) || month > 12 || day > 31 || hours > 23 || minutes > 59 || seconds > 59) throw new RangeError("Invalid device calendar components");
    if (month && day) {
      const leap = !year || year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
      const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      if (day > days[month - 1]) throw new RangeError("Invalid device calendar date");
    }
    return { year, month, day, hours, minutes, seconds, clock: "device-local-unspecified" };
  }
};
function receipt(value) {
  if (!Number.isFinite(value)) throw new RangeError("Invalid host receipt time");
  return value;
}

// src/local/standard/records.ts
var word = (n) => {
  if (!Number.isSafeInteger(n) || n < 0 || n > 65535) throw new RangeError("Record filter must be uint16");
  return n;
};
function encodeRecordAccessQuery(query) {
  if (!query || !["records", "count"].includes(query.mode)) throw new TypeError("Read-only record query required");
  const op = query.mode === "records" ? 1 : 4, operator = query.operator ?? "all";
  if (["all", "first", "last"].includes(operator)) return Uint8Array.of(op, operator === "all" ? 1 : operator === "first" ? 5 : 6);
  const values = operator === "within" ? [word(query.minimum), word(query.maximum)] : ["less-or-equal", "greater-or-equal"].includes(operator) ? [word(query.value)] : (() => {
    throw new TypeError("Invalid record operator");
  })();
  if (values.length === 2 && values[0] > values[1]) throw new RangeError("Record interval is reversed");
  const bytes = new Uint8Array(3 + values.length * 2), view = new DataView(bytes.buffer);
  bytes[0] = op;
  bytes[1] = operator === "within" ? 4 : operator === "less-or-equal" ? 2 : 3;
  bytes[2] = 1;
  values.forEach((v, i) => view.setUint16(3 + i * 2, v, true));
  return bytes;
}
function decodeRecordAccessResponse(data) {
  const r = new Reader(data), opcode = r.u8(), operator = r.u8();
  if (operator !== 0) throw new Error("Invalid record response operator");
  if (opcode === 5) {
    const count = r.u16();
    r.end();
    return { opcode, operator, count };
  }
  if (opcode === 6) {
    const requestedOpcode = r.u8(), responseCode = r.u8();
    r.end();
    return { opcode, operator, requestedOpcode, responseCode };
  }
  throw new Error("Unsupported record response opcode");
}

// src/local/standard/client.ts
var owners = /* @__PURE__ */ new Map();
var boundedInteger = (n, min, max) => {
  if (!Number.isInteger(n) || n < min || n > max) throw new RangeError(`Expected an integer in ${min}..${max}`);
  return n;
};
var text = (value) => {
  if (typeof value !== "string" || !value.trim() || value.length > 256) throw new TypeError("Invalid standard BLE identifier");
  return value;
};
async function connectStandardBle(options) {
  const routing = createSource({ targetUserId: options.targetUserId, connectionId: options.connectionId, deviceId: "pending", transport: options.transport ?? options.bluetooth?.transport ?? options.device?.transport ?? "web-bluetooth" });
  if (!Array.isArray(options.profiles) || !options.profiles.length || options.profiles.length > 16 || typeof options.onMeasurement !== "function") throw new TypeError("One to sixteen profiles and onMeasurement are required");
  const profiles = options.profiles.map((profile) => {
    text(profile.id);
    text(profile.service);
    text(profile.characteristic);
    if (profile.feature) text(profile.feature.characteristic);
    if (profile.recordAccess) text(profile.recordAccess);
    if (!["notify", "indicate"].includes(profile.delivery) || typeof profile.decode !== "function" || profile.feature && typeof profile.feature.decode !== "function") throw new TypeError("Invalid standard BLE profile");
    return Object.freeze({ ...profile, ...profile.feature ? { feature: Object.freeze({ ...profile.feature }) } : {} });
  });
  if (new Set(profiles.map((p) => p.id)).size !== profiles.length || new Set(profiles.map((p) => `${p.service}/${p.characteristic}`)).size !== profiles.length) throw new TypeError("Duplicate BLE profile or characteristic");
  const timeout = boundedInteger(options.operationTimeoutMs ?? 1e4, 1, 6e4), shutdownTimeout = boundedInteger(options.shutdownTimeoutMs ?? 1e3, 1, 5e3), maxPending = boundedInteger(options.maxPendingReadings ?? 8, 1, 64);
  const { signal, onMeasurement, onError, onDisconnect } = options, clock = options.clock ?? Date.now;
  const aborted = () => new DOMException("Standard BLE session closed", "AbortError");
  if (signal?.aborted) throw aborted();
  const bluetooth = options.bluetooth ?? (typeof navigator === "undefined" ? void 0 : navigator.bluetooth);
  if (!options.device && (!bluetooth || !options.bluetooth && globalThis.isSecureContext !== true)) throw new Error("Standard BLE requires a secure Web Bluetooth context or explicit transport");
  let device, source, owned = false, closed = false, cleanupDone = false, ready = false, nativePending = 0, consumerBusy = false;
  let closePromise;
  const token = {}, queue = [], waits = /* @__PURE__ */ new Set();
  const subscriptions = [];
  const features = /* @__PURE__ */ Object.create(null);
  const report = (error) => {
    try {
      onError?.(error);
    } catch {
    }
  };
  const disconnectOwned = () => {
    try {
      if (owned && device?.gatt?.connected) device.gatt.disconnect();
    } catch (error) {
      report(error);
    }
  };
  const unlock = () => {
    if (cleanupDone && nativePending === 0 && device && owners.get(device.id) === token) owners.delete(device.id);
  };
  async function stop(characteristic) {
    let timer;
    nativePending++;
    const stopped = Promise.resolve().then(() => characteristic.stopNotifications()).then((value) => {
      nativePending--;
      unlock();
      return value;
    }, (error) => {
      nativePending--;
      unlock();
      throw error;
    });
    try {
      await Promise.race([stopped, new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("BLE notification shutdown timed out")), shutdownTimeout);
      })]);
    } catch (error) {
      report(error);
    } finally {
      clearTimeout(timer);
    }
  }
  function close(reason = "requested") {
    if (closePromise) return closePromise;
    closed = true;
    ready = false;
    queue.length = 0;
    signal?.removeEventListener("abort", abort);
    device?.removeEventListener("gattserverdisconnected", disconnected);
    for (const sub of subscriptions) sub.characteristic.removeEventListener("characteristicvaluechanged", sub.listener);
    for (const fail of [...waits]) fail(aborted());
    waits.clear();
    closePromise = Promise.resolve().then(async () => {
      await Promise.all(subscriptions.filter((sub) => sub.started).map((sub) => {
        sub.started = false;
        return stop(sub.characteristic);
      }));
      disconnectOwned();
      cleanupDone = true;
      unlock();
    });
    try {
      onDisconnect?.(reason);
    } catch (error) {
      report(error);
    }
    return closePromise;
  }
  function fatal(error) {
    if (!closed) {
      report(error);
      void close("error");
    }
  }
  function abort() {
    void close("aborted");
    disconnectOwned();
  }
  function disconnected() {
    void close("device");
  }
  const assertOpen = () => {
    if (closed || signal?.aborted) throw aborted();
  };
  function operation(promise, label, late, settled) {
    nativePending++;
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = (error, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        waits.delete(fail);
        if (error) reject(error);
        else resolve(value);
      };
      const fail = (error) => finish(error);
      const timer = setTimeout(() => {
        const error = new Error(`Standard BLE ${label} timed out`);
        finish(error);
        fatal(error);
      }, timeout);
      waits.add(fail);
      promise.then((value) => {
        nativePending--;
        if (closed) {
          try {
            late?.(value);
          } catch (error) {
            report(error);
          }
          disconnectOwned();
          unlock();
        } else settled?.(value);
        finish(void 0, value);
      }, (error) => {
        nativePending--;
        unlock();
        finish(error);
      });
      if (closed) fail(aborted());
    });
  }
  function pump() {
    if (!ready || closed || consumerBusy) return;
    while (!closed && queue.length) {
      try {
        const result = onMeasurement(queue.shift());
        if (result && typeof result.then === "function") {
          consumerBusy = true;
          void Promise.resolve(result).then(() => {
            consumerBusy = false;
            pump();
          }, (error) => {
            consumerBusy = false;
            fatal(error);
          });
          return;
        }
      } catch (error) {
        fatal(error);
      }
    }
  }
  signal?.addEventListener("abort", abort, { once: true });
  try {
    const chosen = options.device ? Promise.resolve(options.device) : bluetooth.requestDevice({ filters: [{ services: [...new Set(profiles.map((p) => p.service))] }] });
    device = await new Promise((resolve, reject) => {
      const fail = (error) => reject(error);
      waits.add(fail);
      chosen.then((value) => {
        waits.delete(fail);
        resolve(value);
      }, (error) => {
        waits.delete(fail);
        reject(error);
      });
      if (closed) fail(aborted());
    });
    assertOpen();
    text(device.id);
    if (!device.gatt) throw new Error("Device has no GATT server");
    if (owners.has(device.id) || device.gatt.connected) throw new Error("Device already owned or connected");
    if (owners.size >= 64) throw new RangeError("BLE ownership budget exceeded");
    owners.set(device.id, token);
    owned = true;
    source = createSource({ ...routing, deviceId: device.id });
    device.addEventListener("gattserverdisconnected", disconnected);
    const server = await operation(device.gatt.connect(), "connect");
    assertOpen();
    const services = /* @__PURE__ */ new Map(), featureValues = /* @__PURE__ */ new Map();
    for (const profile of profiles) {
      let service = services.get(profile.service);
      if (!service) {
        service = await operation(server.getPrimaryService(profile.service), "service discovery");
        assertOpen();
        services.set(profile.service, service);
      }
      const key = `${profile.service}/${profile.feature?.characteristic}`;
      let feature = featureValues.get(key);
      if (!feature && profile.feature) {
        const characteristic2 = await operation(service.getCharacteristic(profile.feature.characteristic), "feature discovery");
        assertOpen();
        const data = await operation(characteristic2.readValue(), "feature read");
        assertOpen();
        const decoded = profile.feature.decode(data);
        feature = Object.freeze(decoded);
        featureValues.set(key, feature);
      }
      if (feature) features[profile.id] = feature;
      const characteristic = await operation(service.getCharacteristic(profile.characteristic), "measurement discovery");
      assertOpen();
      let sequence = 0;
      const listener = () => {
        if (closed || !characteristic.value) return;
        const currentSequence = sequence++;
        let measurement;
        try {
          measurement = profile.decode(characteristic.value, receipt(clock()), feature);
        } catch (error) {
          report(error);
          return;
        }
        if (closed) return;
        if (queue.length >= maxPending) {
          fatal(new RangeError("Standard BLE consumer queue full; acquisition closed without silent loss"));
          return;
        }
        queue.push({ source, profileId: profile.id, characteristic: profile.characteristic, sequence: currentSequence, measurement });
        pump();
      };
      const subscription = { characteristic, listener, started: false };
      subscriptions.push(subscription);
      characteristic.addEventListener("characteristicvaluechanged", listener);
      await operation(characteristic.startNotifications(), "subscription", () => {
        void stop(characteristic);
      }, () => {
        subscription.started = true;
      });
      assertOpen();
    }
    ready = true;
    pump();
    assertOpen();
    let recordBusy = false, attributeBusy = false;
    const recordSubscriptions = /* @__PURE__ */ new Map();
    const selectedProfile = (id) => {
      const profile = profiles.find((p) => p.id === id);
      if (!profile) throw new TypeError("Unselected standard profile");
      return profile;
    };
    return {
      source,
      deviceName: device.name,
      features: Object.freeze(features),
      get closed() {
        return closed;
      },
      close: () => close(),
      async readAttribute(profileId, uuid) {
        assertOpen();
        if (attributeBusy || recordBusy) throw new Error("Await the active attribute/record operation");
        text(uuid);
        const p = selectedProfile(profileId), service = services.get(p.service);
        attributeBusy = true;
        try {
          const characteristic = await operation(service.getCharacteristic(uuid), "attribute discovery");
          assertOpen();
          const value = await operation(characteristic.readValue(), "attribute read");
          assertOpen();
          if (value.byteLength > 512) throw new RangeError("Attribute byte limit exceeded");
          return new Uint8Array(value.buffer, value.byteOffset, value.byteLength).slice();
        } finally {
          attributeBusy = false;
        }
      },
      async requestRecords(profileId, query) {
        assertOpen();
        if (recordBusy || attributeBusy) throw new Error("Await the active attribute/record query");
        const profile = selectedProfile(profileId), bytes = encodeRecordAccessQuery(query);
        if (!profile.recordAccess) throw new TypeError("Profile has no record access");
        recordBusy = true;
        let listener, characteristic, rejectReply;
        try {
          const key = `${profile.service}/${profile.recordAccess}`;
          characteristic = recordSubscriptions.get(key);
          if (!characteristic) {
            characteristic = await operation(services.get(profile.service).getCharacteristic(profile.recordAccess), "record discovery");
            assertOpen();
          }
          if (typeof characteristic.writeValueWithResponse !== "function") throw new Error("Native transport cannot issue record queries");
          const c = characteristic, reply = new Promise((resolve, reject) => {
            rejectReply = reject;
            listener = () => {
              try {
                if (!c.value) throw new Error("Missing record response");
                const result2 = decodeRecordAccessResponse(c.value);
                if (result2.opcode === 5 && bytes[0] !== 4 || result2.opcode === 6 && result2.requestedOpcode !== bytes[0]) throw new Error("Record response mismatch");
                resolve(result2);
              } catch (error) {
                reject(error);
              }
            };
            c.addEventListener("characteristicvaluechanged", listener);
          });
          const boundedReply = operation(reply, "record response");
          void boundedReply.catch(() => {
          });
          if (!recordSubscriptions.has(key)) {
            const sub = { characteristic: c, listener: () => {
            }, started: false };
            subscriptions.push(sub);
            await operation(c.startNotifications(), "record subscription", () => {
              void stop(c);
            }, () => {
              sub.started = true;
            });
            recordSubscriptions.set(key, c);
          }
          assertOpen();
          const result = await Promise.all([operation(c.writeValueWithResponse(bytes), "record query"), boundedReply]);
          assertOpen();
          return result[1];
        } catch (error) {
          rejectReply?.(error);
          fatal(error);
          throw error;
        } finally {
          if (listener) characteristic?.removeEventListener("characteristicvaluechanged", listener);
          recordBusy = false;
        }
      }
    };
  } catch (error) {
    if (!closed) report(error);
    await close(signal?.aborted ? "aborted" : "error");
    throw error;
  }
}
export {
  connectStandardBle
};
