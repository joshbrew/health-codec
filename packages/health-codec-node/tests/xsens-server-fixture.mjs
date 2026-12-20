import { createSocket } from "node:dgram";
import { mvnUdpDevice } from "health-codec-node/xsens";
import { packet, source, bind, send, close } from "./xsens-source.mjs";
export function createDevices() {
  const base = mvnUdpDevice({
    profile: "mvn2019-cpp68",
    characterId: 7,
    source,
    udp: {
      localAddress: "127.0.0.1",
      localPort: 0,
      remote: { address: "127.0.0.1" },
    },
    timeoutMs: 5000,
  });
  let sender,
    timer,
    port,
    stopped = false;
  const types = ["02", "21", "22", "23", "12", "13", "25"];
  let index = 0;
  const shutdown = async (context) => {
    stopped = true;
    clearTimeout(timer);
    await base.disconnect(context);
    if (sender) await close(sender);
  };
  const tick = async () => {
    if (stopped) return;
    try {
      const type = types[index++ % types.length],
        bytes = packet(type);
      if (type === "02") {
        const view = new DataView(bytes.buffer);
        bytes[10] = 0x82;
        view.setUint32(28, 0x7fc01234);
        view.setFloat32(32, -0);
        view.setFloat32(36, Infinity);
      }
      await send(sender, port, bytes);
    } catch {}
    if (!stopped) timer = setTimeout(tick, 5);
  };
  return {
    mvn: {
      device: {
        ...base,
        async setup(input, context) {
          const r = await base.setup(input, context);
          port = base.api.udp().address().port;
          sender = createSocket("udp4");
          await bind(sender);
          stopped = false;
          void tick();
          return r;
        },
        disconnect: shutdown,
      },
      setup: {},
    },
  };
}
