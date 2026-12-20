export const source = {
  targetUserId: "fixture-owner",
  connectionId: "metawear-fixture",
  deviceId: "selected",
  transport: "bluetooth",
};
export class MetaWearLink {
  id = "selected";
  maxWriteBytes = 20;
  closed = false;
  closeCalls = 0;
  calls = [];
  receive = () => {};
  silent = new Set();
  config = new Map();
  wrongReadback = false;
  constructor(variant = "mms") {
    this.modules = new Map([
      [1, [0, 0]],
      [3, variant === "mms" ? [4, 0] : [1, 2]],
      [4, [1, 0, 0, 1, 3]],
      [17, [0, 10]],
      [19, variant === "mms" ? [1, 0] : [0, 1]],
      [21, [0, 2]],
      [25, [0, 3]],
    ]);
  }
  async subscribe(receive) {
    this.receive = receive;
  }
  emit(bytes) {
    this.receive(Uint8Array.from(bytes));
  }
  async write(input) {
    if (this.closed) throw Error("closed fixture");
    const bytes = Array.from(input);
    this.calls.push(bytes);
    const [module, reg, ...data] = bytes,
      key = `${module}:${reg & 63}`;
    if (reg & 128) {
      if (this.silent.has(key)) return;
      const payload =
        reg === 128
          ? (this.modules.get(module) ?? [])
          : module === 4 && reg === 129
            ? [data[0], 0xc8, 0]
            : module === 17 && reg === 140
              ? [87, 4, 16]
              : (this.config.get(key) ?? []);
      this.emit([
        module,
        reg,
        ...(this.wrongReadback && reg !== 128 ? [] : payload),
      ]);
    } else this.config.set(key, data);
  }
  async read() {
    return new TextEncoder().encode("1.7.2");
  }
  async close() {
    this.closed = true;
    this.closeCalls++;
    return { forced: false };
  }
}
export function metawearFakeGatt(link = new MetaWearLink()) {
  class Characteristic extends EventTarget {
    properties = { writeWithoutResponse: true };
    value;
    started = 0;
    async startNotifications() {
      this.started++;
      link.receive = (bytes) => {
        this.value = new DataView(
          bytes.buffer,
          bytes.byteOffset,
          bytes.byteLength,
        );
        this.dispatchEvent(new Event("characteristicvaluechanged"));
      };
      return this;
    }
    async stopNotifications() {}
    async readValue() {
      const bytes = await link.read();
      return new DataView(bytes.buffer);
    }
    async writeValueWithoutResponse(bytes) {
      return link.write(bytes);
    }
    async writeValueWithResponse() {
      throw Error("must prefer without response");
    }
  }
  const command = new Characteristic(),
    response = new Characteristic();
  const gatt = {
    connected: false,
    async connect() {
      this.connected = true;
      return this;
    },
    disconnect() {
      this.connected = false;
    },
    async getPrimaryService() {
      return {
        async getCharacteristic(uuid) {
          return uuid.startsWith("326a9006") ? response : command;
        },
      };
    },
  };
  const device = new EventTarget();
  Object.assign(device, { id: "selected", name: "MetaWear fixture", gatt });
  return { device, gatt, link, command, response };
}
