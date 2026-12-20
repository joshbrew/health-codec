import { readFileSync } from "node:fs";
export const reference = JSON.parse(
  readFileSync(new URL("./vernier-reference.json", import.meta.url), "utf8"),
);
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "capture",
  deviceId: "registration",
  transport: "bluetooth",
};
export const response = (command, counter, payload = []) =>
  Uint8Array.of(0x58, payload.length + 6, 0, 0, command, counter, ...payload);
export class Link {
  id = "selected";
  closed = false;
  maxWriteBytes = 20;
  closeCalls = 0;
  calls = [];
  chunks = [];
  staged = [];
  silent = new Set();
  receive = () => {};
  afterStart;
  subscribe(receive) {
    this.receive = receive;
    return Promise.resolve();
  }
  emit(raw) {
    for (let p = 0; p < raw.length; p += 13)
      this.receive(Uint8Array.from(raw.slice(p, p + 13)));
  }
  async write(bytes) {
    this.chunks.push(bytes.slice());
    this.staged.push(...bytes);
    if (this.staged.length < 2 || this.staged.length < this.staged[1]) return;
    const request = this.staged.splice(0, this.staged[1]);
    this.calls.push(request);
    const cmd = request[4],
      counter = request[2];
    if (this.silent.has(cmd)) return;
    const name = {
      16: "getStatus",
      80: "getSensorInfo",
      81: "getAvailableSensors",
      85: "getInfo",
      86: "getDefaultSensors",
    }[cmd];
    let payload = name ? reference.replies[name].slice(6) : [0];
    if (cmd === 80) {
      payload = [...payload];
      payload[0] = request[5];
      payload[6] = 0;
      payload[144] = payload[145] = payload[146] = payload[147] = 0;
    }
    this.emit(
      response(
        cmd,
        counter,
        this.rewritePayload?.(cmd, payload, request) ?? payload,
      ),
    );
    if (cmd === 24) this.afterStart?.(this);
  }
  close() {
    this.closeCalls++;
    this.closed = true;
    return { forced: false };
  }
}
export const options = (link, extra = {}) => ({
  source,
  expectedDeviceId: link.id,
  openLink: () => link,
  ...extra,
});
export class Characteristic extends EventTarget {
  properties = { writeWithoutResponse: true };
  value;
  starts = 0;
  stops = 0;
  async startNotifications() {
    this.starts++;
  }
  async stopNotifications() {
    this.stops++;
  }
  async writeValueWithResponse(b) {
    await this.write(b);
  }
  async writeValueWithoutResponse(b) {
    await this.write(b);
  }
  async readValue() {
    return this.value;
  }
  write = async () => {};
  emit(bytes) {
    const whole = new Uint8Array(bytes.length + 6);
    whole.set(bytes, 3);
    this.value = new DataView(whole.buffer, 3, bytes.length);
    this.dispatchEvent(new Event("characteristicvaluechanged"));
  }
}
export class Device extends EventTarget {
  id = "selected";
  command = new Characteristic();
  response = new Characteristic();
  disconnects = 0;
  constructor(link = new Link()) {
    super();
    this.link = link;
    this.command.write = (b) => link.write(b);
    link.subscribe((bytes) => this.response.emit(bytes));
    const self = this;
    this.gatt = {
      connected: false,
      async connect() {
        this.connected = true;
        return this;
      },
      disconnect() {
        this.connected = false;
        self.disconnects++;
      },
      async getPrimaryService() {
        return {
          getCharacteristic: async (uuid) =>
            uuid === "f4bf14a6-c7d5-4b6d-8aa8-df1a7c83adcb"
              ? self.command
              : self.response,
        };
      },
    };
  }
}
export class HidDevice extends EventTarget {
  opened = false;
  vendorId = 0x08f7;
  productId = 0x0010;
  collections = [{ outputReports: [{ reportId: 0 }] }];
  reports = [];
  closeCalls = 0;
  constructor(link = new Link()) {
    super();
    this.link = link;
    link.maxWriteBytes = 63;
    link.subscribe((bytes) => {
      const report = new Uint8Array(70);
      report[3] = bytes.length;
      report.set(bytes, 4);
      const e = new Event("inputreport");
      e.data = new DataView(report.buffer, 3, 64);
      e.reportId = 0;
      this.dispatchEvent(e);
    });
  }
  async open() {
    this.opened = true;
  }
  async close() {
    this.closeCalls++;
    this.opened = false;
  }
  async sendReport(id, bytes) {
    this.reports.push({ id, bytes: bytes.slice() });
    await this.link.write(bytes.subarray(1, 1 + bytes[0]));
  }
}
