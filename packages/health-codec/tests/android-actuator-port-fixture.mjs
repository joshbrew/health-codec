import { envelopeFixture } from "./android-envelope-fixture.mjs";
/** Wire peer only. A real MessageChannel carries fixtures;no Android/WebView/SDK output is executed. */
export function actuatorPortFixture(MessageChannel, options = {}) {
  const { port1, port2 } = new MessageChannel(),
    protocol = options.manager ? "vibrator-manager" : "vibrator",
    channel = "health-codec.android-" + protocol,
    token = "actuator-token-000000000001",
    fixture = envelopeFixture(options),
    requests = [];
  let ready = false,
    pendingOpen,
    detached = false;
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
      JSON.stringify({ channel, token, id: r.id, reply: value }),
    );
  }
  port2.addEventListener("message", async (e) => {
    const r = JSON.parse(e.data);
    if (r.channel !== channel || r.token !== token)
      throw Error("Fixture binding mismatch");
    if (r.type === "ready") {
      ready = true;
      return;
    }
    if (r.type === "detach") {
      detached = true;
      return;
    }
    if (!ready) throw Error("Fixture received request before ready");
    requests.push(r);
    if (options.delayOpen && r.method === "open") {
      pendingOpen = r;
      return;
    }
    await reply(r);
  });
  port2.start();
  return {
    port: port1,
    peer: port2,
    protocol,
    channel,
    token,
    fixture,
    requests,
    get ready() {
      return ready;
    },
    get detached() {
      return detached;
    },
    async finishOpen() {
      if (!pendingOpen) throw Error("No delayed open");
      const r = pendingOpen;
      pendingOpen = undefined;
      await reply(r);
    },
    send(v) {
      port2.postMessage(typeof v === "string" ? v : JSON.stringify(v));
    },
    closeNative() {
      port2.postMessage(JSON.stringify({ channel, token, type: "closed" }));
    },
    close() {
      port1.close();
      port2.close();
    },
  };
}
