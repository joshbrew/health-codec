import { windowsInputFixture } from "./windows-input-fixture.mjs";
export const windowsFrameChannel = "health-codec.windows-input-haptics";
export class WindowsFrameWindow extends EventTarget {
  top = this;
}
/** JS wire peer only;does not run WebView2 or WinRT. */
export class WindowsWebViewFixture extends EventTarget {
  nativeExtension() {
    return "native-extension";
  }
  token = "windows-token-000000000001";
  source = windowsInputFixture();
  requests = [];
  ready = false;
  delayOpen = false;
  pendingOpen = undefined;
  postMessage(payload) {
    const r = JSON.parse(payload);
    if (r.channel !== windowsFrameChannel || r.token !== this.token) return;
    if (r.type === "ready") {
      this.ready = true;
      return;
    }
    if (r.type === "detach") return;
    if (!this.ready) throw Error("Missing native ready handshake");
    this.requests.push(r);
    if (this.delayOpen && r.method === "open") {
      this.pendingOpen = r;
      return;
    }
    void this.reply(r);
  }
  async reply(r) {
    const reply = await this.source.host.request(r.method, r.request);
    this.emit(
      JSON.stringify({
        channel: windowsFrameChannel,
        token: this.token,
        id: r.id,
        reply,
      }),
    );
  }
  async finishOpen() {
    const r = this.pendingOpen;
    if (!r) throw Error("No delayed open");
    this.pendingOpen = undefined;
    await this.reply(r);
  }
  emit(data) {
    const e = new Event("message");
    Object.defineProperty(e, "data", { value: data });
    this.dispatchEvent(e);
  }
  offer(window, token = this.token) {
    this.token = token;
    this.ready = false;
    if (window.__healthCodecWindowsInputBootstrap(token) !== true)
      throw Error("Native arm rejected");
    this.emit(
      JSON.stringify({ channel: windowsFrameChannel, token, type: "port" }),
    );
  }
  closeNative() {
    this.emit(
      JSON.stringify({
        channel: windowsFrameChannel,
        token: this.token,
        type: "closed",
      }),
    );
  }
}
export function windowsFramePortFixture(
  MessageChannel,
  { delayOpen = false } = {},
) {
  const { port1, port2 } = new MessageChannel(),
    peer = new WindowsWebViewFixture();
  peer.delayOpen = delayOpen;
  // Replies are sent to a real channel rather than the WebView event wrapper.
  peer.emit = (data) => port2.postMessage(data);
  port2.addEventListener("message", (e) => peer.postMessage(e.data));
  port2.start();
  return {
    port: port1,
    peer,
    token: peer.token,
    close() {
      port1.close();
      port2.close();
    },
  };
}
