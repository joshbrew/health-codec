/** JS protocol endpoint fixture only. Uses a real MessageChannel;does not execute Android WebView. */
export function viewPortFixture(
  MessageChannel,
  catalog,
  makeFixture,
  { delayOpen = false } = {},
) {
  const { port1, port2 } = new MessageChannel(),
    token = "fixture-token-000000000001",
    fixture = makeFixture(catalog),
    requests = [];
  let ready = false,
    pendingOpen,
    closed = false;
  port2.addEventListener("message", async (event) => {
    const r = JSON.parse(event.data);
    if (r.type === "ready") {
      ready = true;
      return;
    }
    if (r.type === "detach") {
      closed = true;
      fixture.invalidate();
      return;
    }
    requests.push(r);
    if (!ready) throw Error("Missing ready");
    if (delayOpen && r.method === "open") {
      pendingOpen = r;
      return;
    }
    await reply(r);
  });
  port2.start();
  async function reply(r) {
    let value;
    try {
      value = {
        ok: true,
        value: await fixture.bridge.request(r.method, r.request),
      };
    } catch (error) {
      value = { ok: false, error };
    }
    port2.postMessage(
      JSON.stringify({
        channel: "health-codec.android-view-feedback",
        token,
        id: r.id,
        reply: value,
      }),
    );
  }
  return {
    port: port1,
    peer: port2,
    token,
    fixture,
    requests,
    get ready() {
      return ready;
    },
    get detached() {
      return closed;
    },
    async finishOpen() {
      if (!pendingOpen) throw Error("No pending open");
      const r = pendingOpen;
      pendingOpen = undefined;
      await reply(r);
    },
    send(value) {
      port2.postMessage(
        typeof value === "string" ? value : JSON.stringify(value),
      );
    },
    closeNative() {
      fixture.invalidate();
      port2.postMessage(
        JSON.stringify({
          channel: "health-codec.android-view-feedback",
          token,
          type: "closed",
        }),
      );
    },
    close() {
      port1.close();
      port2.close();
    },
  };
}
export class BootstrapWindow extends EventTarget {
  top = this;
  emit(data, ports = []) {
    const e = new Event("message");
    Object.defineProperties(e, {
      data: { value: data },
      ports: { value: ports },
    });
    this.dispatchEvent(e);
  }
}
export const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
