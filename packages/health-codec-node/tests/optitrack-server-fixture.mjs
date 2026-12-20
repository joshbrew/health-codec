import { createSocket } from "node:dgram";
import { natNetUdpDevice } from "health-codec-node/optitrack";
import {
  source,
  packet,
  specialFrame,
  bind,
  send,
  close,
} from "./optitrack-source.mjs";
export function createDevices() {
  const group = "239.255.42.98",
    base = natNetUdpDevice({
      profile: "natnet-4.2",
      source,
      channels: { emg: [{ kind: "device", id: 3, channel: 0 }] },
      metrics: ["activity", "events", "profile", "emg"],
      udp: {
        localAddress: "0.0.0.0",
        localPort: 0,
        remote: { address: "127.0.0.1" },
        multicast: { group, interfaceAddress: "127.0.0.1" },
      },
      timeoutMs: 5000,
    });
  let sender,
    port,
    timer,
    stopped = false,
    index = 0;
  const tick = async () => {
    if (stopped) return;
    try {
      const bytes = index++ % 2 ? packet("all-models") : specialFrame();
      await new Promise((resolve, reject) =>
        sender.send(bytes, port, group, (e) => (e ? reject(e) : resolve())),
      );
    } catch {}
    if (!stopped) timer = setTimeout(tick, 10);
  };
  return {
    mocap: {
      device: {
        ...base,
        async setup(input, context) {
          const ready = await base.setup(input, context);
          port = base.api.udp().address().port;
          sender = createSocket("udp4");
          await bind(sender);
          sender.setMulticastInterface("127.0.0.1");
          sender.setMulticastLoopback(true);
          sender.setMulticastTTL(1);
          stopped = false;
          void tick();
          return ready;
        },
        async disconnect(context) {
          stopped = true;
          clearTimeout(timer);
          await base.disconnect(context);
          if (sender) await close(sender);
        },
      },
      setup: {},
    },
  };
}
