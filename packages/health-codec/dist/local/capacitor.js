// src/transports/bluetooth/capacitor.ts
var aliases = { heart_rate: "180d", heart_rate_measurement: "2a37", battery_service: "180f", battery_level: "2a19", device_information: "180a" };
function normalizeBleUuid(input) {
  let uuid = (aliases[input] ?? input).toLowerCase();
  if (/^[0-9a-f]{4}$/.test(uuid)) uuid = `0000${uuid}-0000-1000-8000-00805f9b34fb`;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(uuid)) throw new TypeError(`Unsupported BLE UUID: ${input}`);
  return uuid;
}
var owners = /* @__PURE__ */ new WeakMap();
var bounded = (n, max) => {
  if (!Number.isInteger(n) || n < 1 || n > max) throw new RangeError(`Expected integer 1..${max}`);
  return n;
};
var copy = (v) => new DataView(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength));
function createCapacitorBluetooth(client, options = {}) {
  const timeout = bounded(options.operationTimeoutMs ?? 1e4, 6e4), maxPending = bounded(options.maxPendingOperations ?? 16, 256);
  const maxBytes = bounded(options.maxNotificationBytes ?? 65536, 1048576);
  let ready = false;
  const devices = /* @__PURE__ */ new Map();
  const report = (error) => {
    try {
      options.onError?.(error);
    } catch {
    }
  };
  let shared = owners.get(client);
  if (!shared) {
    shared = /* @__PURE__ */ new Map();
    owners.set(client, shared);
  }
  class CapacitorDevice extends EventTarget {
    constructor(id, name, requiredServices) {
      super();
      this.id = id;
      this.name = name;
      this.requiredServices = requiredServices;
      this.gatt = new NativeGatt(this);
    }
    id;
    name;
    requiredServices;
    transport = "capacitor-ble";
    gatt;
  }
  class NativeGatt {
    constructor(device) {
      this.device = device;
    }
    device;
    connected = false;
    active = false;
    poisoned = false;
    pending = 0;
    tail = Promise.resolve();
    closing;
    inFlight = /* @__PURE__ */ new Set();
    chars = /* @__PURE__ */ new Map();
    discovered;
    operation(fn) {
      if (!this.active || this.poisoned) return Promise.reject(new Error("BLE session closed; obtain a new device session"));
      if (this.pending >= maxPending) return Promise.reject(new Error("BLE operation queue is full"));
      this.pending++;
      const task = this.tail.then(async () => {
        if (!this.active || this.poisoned) throw new Error("BLE session closed");
        let timer;
        try {
          const native = fn();
          this.inFlight.add(native);
          void native.then(() => this.inFlight.delete(native), () => this.inFlight.delete(native));
          return await Promise.race([native, new Promise((_, reject) => {
            timer = setTimeout(() => {
              this.poisoned = true;
              void this.close().catch(report);
              reject(new Error("Native BLE operation timed out; session closed"));
            }, timeout);
          })]);
        } finally {
          clearTimeout(timer);
        }
      });
      this.tail = task.catch(() => {
      });
      return task.finally(() => {
        this.pending--;
      });
    }
    async connect() {
      if (this.active || this.poisoned || shared.has(this.device.id)) throw new Error("BLE device already owned, or session cannot be reused");
      shared.set(this.device.id, this);
      this.active = true;
      try {
        await this.operation(async () => {
          await client.connect(this.device.id, () => {
            void this.close(false);
          });
          if (!this.active) {
            await client.disconnect(this.device.id);
            throw new Error("BLE connect completed after session closed");
          }
          if (client.getServices) {
            const services = await client.getServices(this.device.id);
            if (!this.active) {
              await client.disconnect(this.device.id);
              throw new Error("BLE discovery completed after session closed");
            }
            if (services.length > 64 || services.some((s) => s.characteristics.length > 128)) throw new RangeError("Native BLE service inventory exceeds limit");
            this.discovered = new Map(services.map((s) => [normalizeBleUuid(s.uuid), new Map(s.characteristics.map((c) => [normalizeBleUuid(c.uuid), { ...c.properties }]))]));
            if (this.device.requiredServices.some((s) => !this.discovered.has(s))) throw new Error("Native device does not expose all required services");
          }
          this.connected = true;
        });
        if (!this.active) throw new Error("BLE device disconnected during connect");
        return this;
      } catch (error) {
        await this.close();
        throw error;
      }
    }
    async getPrimaryService(uuid) {
      if (!this.connected) throw new Error("BLE device not connected");
      const service = normalizeBleUuid(uuid);
      if (this.discovered && !this.discovered.has(service)) throw new Error(`Native BLE service absent: ${service}`);
      return { getCharacteristic: async (input) => {
        const characteristic = normalizeBleUuid(input), key = `${service}/${characteristic}`;
        if (!this.connected) throw new Error("BLE device not connected");
        const properties = this.discovered?.get(service)?.get(characteristic);
        if (this.discovered && !properties) throw new Error(`Native BLE characteristic absent: ${characteristic}`);
        let result = this.chars.get(key);
        if (!result) {
          result = new NativeCharacteristic(this, this.device.id, service, characteristic, properties);
          this.chars.set(key, result);
        }
        return result;
      } };
    }
    disconnect() {
      void this.close().catch(report);
    }
    async close(native = true) {
      if (this.closing) return this.closing;
      if (!this.active) return;
      this.active = false;
      this.connected = false;
      this.poisoned = true;
      for (const characteristic of this.chars.values()) characteristic.invalidate();
      this.device.dispatchEvent(new Event("gattserverdisconnected"));
      this.closing = (async () => {
        let timer;
        try {
          if (native) await Promise.race([client.disconnect(this.device.id), new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error("Native BLE disconnect timed out; device remains quarantined")), timeout);
          })]);
          void Promise.allSettled([...this.inFlight]).then(() => {
            if (shared.get(this.device.id) === this) shared.delete(this.device.id);
          });
        } finally {
          clearTimeout(timer);
        }
      })();
      return this.closing;
    }
  }
  class NativeCharacteristic extends EventTarget {
    constructor(gatt, id, service, uuid, properties) {
      super();
      this.gatt = gatt;
      this.id = id;
      this.service = service;
      this.uuid = uuid;
      this.properties = properties;
    }
    gatt;
    id;
    service;
    uuid;
    properties;
    value;
    notifications = false;
    valid = true;
    invalidate() {
      this.valid = false;
      this.notifications = false;
    }
    async readValue() {
      const value = await this.gatt.operation(() => client.read(this.id, this.service, this.uuid));
      if (value.byteLength > maxBytes) throw new RangeError("BLE read exceeds byte limit");
      return copy(value);
    }
    async startNotifications() {
      if (this.notifications) return this;
      await this.gatt.operation(async () => {
        await client.startNotifications(this.id, this.service, this.uuid, (value) => {
          if (!this.valid || !this.gatt.connected) return;
          if (value.byteLength > maxBytes) {
            report(new RangeError("BLE notification exceeds byte limit"));
            this.gatt.disconnect();
            return;
          }
          this.value = copy(value);
          this.dispatchEvent(new Event("characteristicvaluechanged"));
        });
        if (!this.valid) {
          await client.stopNotifications(this.id, this.service, this.uuid);
          return;
        }
        this.notifications = true;
      });
      return this;
    }
    async stopNotifications() {
      if (!this.notifications) return this;
      await this.gatt.operation(() => client.stopNotifications(this.id, this.service, this.uuid));
      this.notifications = false;
      return this;
    }
    async writeValueWithResponse(bytes) {
      const value = copy(new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength));
      await this.gatt.operation(() => client.write(this.id, this.service, this.uuid, value));
    }
    async writeValueWithoutResponse(bytes) {
      const value = copy(new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength));
      await this.gatt.operation(() => client.writeWithoutResponse(this.id, this.service, this.uuid, value));
    }
    /** UART only: explicit fragmentation, never applied implicitly to control point packets. */
    async writeChunks(bytes, chunkBytes = 20, withoutResponse = false) {
      bounded(chunkBytes, 512);
      if (bytes.byteLength > 1048576) throw new RangeError("UART command exceeds limit");
      for (let at = 0; at < bytes.length; at += chunkBytes) {
        const chunk = bytes.slice(at, at + chunkBytes);
        if (withoutResponse) await this.writeValueWithoutResponse(chunk);
        else await this.writeValueWithResponse(chunk);
      }
    }
  }
  return {
    transport: "capacitor-ble",
    async initialize(settings) {
      await client.initialize(settings);
      ready = true;
    },
    isEnabled: () => client.isEnabled(),
    async getMtu(id) {
      const device = devices.get(id);
      if (!device?.gatt.connected || !client.getMtu) throw new Error("Connected native device and getMtu capability required");
      const mtu = await device.gatt.operation(() => client.getMtu(id));
      if (!Number.isInteger(mtu) || mtu < 23 || mtu > 517) throw new RangeError("Native MTU outside 23..517");
      return mtu;
    },
    async requestDevice(options2) {
      if (!ready) throw new Error("Call and await native BLE initialize() first");
      if (options2.filters.length !== 1) throw new TypeError("Native chooser accepts exactly one filter; OR filters cannot be represented faithfully");
      const filter = options2.filters[0];
      if (!filter.services?.length && !filter.name && !filter.namePrefix) throw new TypeError("A service or name filter is required");
      const result = await client.requestDevice({ ...filter, services: filter.services?.map(normalizeBleUuid), optionalServices: options2.optionalServices?.map(normalizeBleUuid) });
      if (!result.deviceId) throw new Error("Native chooser returned no device ID");
      if (shared.has(result.deviceId)) throw new Error("BLE device already owned");
      if ((filter.services?.length ?? 0) > 1 && !client.getServices) throw new Error("Multiple mandatory services require native service discovery");
      const device = new CapacitorDevice(result.deviceId, result.name, filter.services?.map(normalizeBleUuid) ?? []);
      devices.set(result.deviceId, device);
      return device;
    },
    async close() {
      const result = await Promise.allSettled([...devices.values()].map((d) => d.gatt.close()));
      devices.clear();
      const failed = result.find((r) => r.status === "rejected");
      if (failed?.status === "rejected") throw failed.reason;
    }
  };
}
export {
  createCapacitorBluetooth,
  normalizeBleUuid
};
