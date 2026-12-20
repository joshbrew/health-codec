import { movisensCharacteristics } from "../../dist/local/movisens.js";
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "capture",
  deviceId: "movisens-registration",
  transport: "bluetooth",
};
export const uuid = (key) => movisensCharacteristics[key].uuid;
export const raw = {
  hrMean: Uint8Array.of(72, 0),
  rmssd: Uint8Array.of(31, 0),
  tapMarker: Uint8Array.of(4, 3, 2, 1),
  skinTemperature: Uint8Array.of(196, 9),
  currentTimeMs: Uint8Array.of(255, 255, 255, 255, 255, 255, 255, 127),
};
export const buffered = (values = [100, 200], time = 16909060) => {
  const b = new Uint8Array(5 + values.length * 2),
    v = new DataView(b.buffer);
  v.setUint32(0, time, true);
  v.setUint8(4, values.length);
  values.forEach((n, i) => v.setInt16(5 + 2 * i, n, true));
  return b;
};
export class Link {
  id = "selected-device";
  security = "unprotected";
  maxWriteBytes = 20;
  closed = false;
  ready = Promise.resolve();
  handlers = new Map();
  calls = [];
  closeCalls = 0;
  async read(a) {
    this.calls.push(["read", a.uuid]);
    return this.values?.[a.uuid] ?? raw.hrMean;
  }
  async write(a, b) {
    this.calls.push(["write", a.uuid, b.slice()]);
  }
  async subscribe(a, mode, receive) {
    this.calls.push(["subscribe", a.uuid, mode]);
    this.handlers.set(a.uuid, receive);
  }
  emit(key, bytes) {
    this.handlers.get(uuid(key))?.(bytes);
  }
  close() {
    this.closeCalls++;
    this.closed = true;
    return { forced: false };
  }
}
export function options(link, extra = {}) {
  return {
    protocol: "docs-1.15",
    source,
    expectedDeviceId: link.id,
    subscriptions: [],
    openLink: () => link,
    ...extra,
  };
}
export class Characteristic extends EventTarget {
  value;
  properties = { notify: true, indicate: false };
  bytes = raw.hrMean;
  starts = 0;
  stops = 0;
  writes = [];
  async readValue() {
    return new DataView(
      this.bytes.buffer,
      this.bytes.byteOffset,
      this.bytes.byteLength,
    );
  }
  async writeValueWithResponse(b) {
    this.writes.push(b.slice());
  }
  async startNotifications() {
    this.starts++;
  }
  async stopNotifications() {
    this.stops++;
  }
  emit(bytes) {
    this.value = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    this.dispatchEvent(new Event("characteristicvaluechanged"));
  }
}
export class Device extends EventTarget {
  id = "selected-device";
  name = "synthetic Movisens";
  chars = new Map();
  disconnects = 0;
  constructor() {
    super();
    this.gatt = {
      connected: false,
      connect: async () => {
        this.gatt.connected = true;
        return this.gatt;
      },
      disconnect: () => {
        this.disconnects++;
        this.gatt.connected = false;
        this.dispatchEvent(new Event("gattserverdisconnected"));
      },
      getPrimaryService: async () => ({
        getCharacteristic: async (u) =>
          this.chars.get(u) ??
          (() => {
            throw Error("fixture missing characteristic");
          })(),
      }),
    };
  }
}
