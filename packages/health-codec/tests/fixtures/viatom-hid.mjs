import { fileFixture } from "./viatom-files.mjs";
import { authFixture } from "./viatom-auth.mjs";
export function hidFixture({
  native = false,
  peer,
  inputChunk = 63,
  ...options
} = {}) {
  const f =
    peer ??
    (native
      ? authFixture({ branch: "2D010001", fragment: 65535, ...options })
      : fileFixture("oxy2", { fragment: 65535, ...options }));
  const events = new EventTarget(),
    state = { opens: 0, closes: 0, sent: [] };
  const descriptor = {
    reportId: 0,
    items: [{ reportSize: 8, reportCount: 64 }],
  };
  class Device extends EventTarget {
    vendorId = 0x1915;
    productId = 0xf33c;
    opened = false;
    collections = [{ inputReports: [descriptor], outputReports: [descriptor] }];
    async open() {
      state.opens++;
      this.opened = true;
      await f.link.subscribe((bytes) => {
        for (let p = 0; p < bytes.length; p += inputChunk) {
          const part = bytes.slice(p, p + inputChunk),
            raw = new Uint8Array(64);
          raw[0] = part.length;
          raw.set(part, 1);
          this.emit(raw);
        }
      });
    }
    async close() {
      state.closes++;
      this.opened = false;
      await f.link.close();
    }
    async sendReport(reportId, raw) {
      state.sent.push({ reportId, raw: raw.slice() });
      await f.link.write(raw.slice(1, 1 + raw[0]));
    }
    emit(raw, id = 0) {
      const event = new Event("inputreport");
      Object.assign(event, {
        reportId: id,
        data: new DataView(raw.buffer, raw.byteOffset, raw.byteLength),
      });
      this.dispatchEvent(event);
    }
  }
  const device = new Device(),
    { openLink, fileAccess, ...base } = f.options;
  return {
    ...f,
    device,
    events,
    hidState: state,
    options: {
      ...base,
      source: { ...base.source, transport: "web-hid" },
      hid: { id: "selected", device, events },
      fileAccess: native
        ? {
            mode: "o2rings-hid-no-reply",
            expectedBranch: "2D010001",
            autoRtSwitch: 0,
            quietMs: 100,
            clearFileReadState: true,
            unixSeconds: 1700000000,
          }
        : fileAccess,
    },
  };
}
