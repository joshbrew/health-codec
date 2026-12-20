import { source, config, frame, exg, join, port } from "./mentalab-wire.mjs";
export { source, config, frame, exg, join };
export function info(width = 8, word = 1234) {
  const b = new Uint8Array(22);
  b.set(new TextEncoder().encode("Explore_Test123"));
  b[16] = word & 255;
  b[17] = word >>> 8;
  b[18] = 6;
  b[19] = 255;
  b[20] = 1;
  b[21] = 0x21;
  return frame(99, b, width);
}
export const ack = (opcode, width = 8) =>
  frame(192, Uint8Array.of(opcode), width);
export const status = (opcode, value = 0, width = 8) =>
  frame(193, Uint8Array.of(opcode, 0, 0, 0, 0, value), width);
export function duplex(parts = [info()], onWrite) {
  const p = port(parts),
    writes = [];
  return Object.assign(p, {
    writes,
    async write(input) {
      if (p.closed) throw Error("closed");
      const b = Uint8Array.from(input);
      writes.push(b);
      await onWrite?.(b, p);
    },
  });
}
export const options = (p, extra = {}) => ({
  ...config,
  source,
  transport: { kind: "host", protocol: "ble", openPort: () => p },
  timeoutMs: 1000,
  closeTimeoutMs: 100,
  ...extra,
});
export function responding(parts = [info()]) {
  return duplex(parts, (b, p) => {
    if (b[0] === 0xa0) p.push(join(ack(b[8]), exg(), status(b[8], 255)));
  });
}
export function bleDevice(onWrite) {
  class Characteristic extends EventTarget {
    value;
    properties = { writeWithoutResponse: true };
    notifications = 0;
    async startNotifications() {
      this.notifications++;
      if (this === rx) emit(info());
    }
    async stopNotifications() {}
    async readValue() {
      return new DataView(new ArrayBuffer(0));
    }
    async writeValueWithResponse() {
      throw Error("unexpected response write");
    }
    async writeValueWithoutResponse(b) {
      writes.push(Uint8Array.from(b));
      if (onWrite) await onWrite(b, emit);
      else emit(join(ack(b[8]), exg(), status(b[8], 7)));
    }
  }
  const writes = [],
    tx = new Characteristic(),
    rx = new Characteristic();
  let connected = false,
    connects = 0,
    disconnects = 0;
  const device = new EventTarget();
  Object.assign(device, {
    id: "native-ble",
    name: "Explore_Test123",
    gatt: {
      get connected() {
        return connected;
      },
      async connect() {
        connects++;
        connected = true;
        return this;
      },
      disconnect() {
        disconnects++;
        connected = false;
      },
      async getPrimaryService(uuid) {
        if (uuid !== "fffe0001-b5a3-f393-e0a9-e50e24dcca9e")
          throw Error("bad service");
        return {
          async getCharacteristic(id) {
            if (id === "fffe0002-b5a3-f393-e0a9-e50e24dcca9e") return tx;
            if (id === "fffe0003-b5a3-f393-e0a9-e50e24dcca9e") return rx;
            throw Error("bad characteristic");
          },
        };
      },
    },
  });
  function emit(bytes) {
    for (let i = 0; i < bytes.length; i += 17) {
      const b = bytes.slice(i, i + 17);
      rx.value = new DataView(b.buffer, b.byteOffset, b.byteLength);
      rx.dispatchEvent(new Event("characteristicvaluechanged"));
    }
  }
  return {
    device,
    writes,
    emit,
    rx,
    get connects() {
      return connects;
    },
    get disconnects() {
      return disconnects;
    },
  };
}
export function usbPort({ vendor = 0x0483, product = 0x5740 } = {}) {
  let controller;
  const writes = [];
  let opens = 0,
    closes = 0,
    configuration;
  const native = {
    readable: null,
    writable: null,
    getInfo: () => ({ usbVendorId: vendor, usbProductId: product }),
    async open(options) {
      opens++;
      configuration = options;
      this.readable = new ReadableStream({
        start(c) {
          controller = c;
          c.enqueue(Uint8Array.of(1, 2, 3));
        },
      });
      this.writable = new WritableStream({
        write: (b) => {
          const bytes = Uint8Array.from(b);
          writes.push(bytes);
          if (bytes[0] === 0xe5) controller.enqueue(Uint8Array.of(4, 5));
          else if (bytes[0] === 0xe4) controller.enqueue(join(info(), exg()));
          else controller.enqueue(join(ack(bytes[8]), status(bytes[8])));
        },
      });
    },
    async close() {
      closes++;
      this.readable = null;
      this.writable = null;
    },
  };
  return {
    native,
    writes,
    get opens() {
      return opens;
    },
    get closes() {
      return closes;
    },
    get configuration() {
      return configuration;
    },
  };
}
