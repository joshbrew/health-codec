import { createSocket } from "node:dgram";
import { viconOscUdpDevice } from "health-codec-node/vicon";
import { source, specialPacket, bind, send, close } from "./vicon-source.mjs";
export function createDevices() {
  const base = viconOscUdpDevice({
    profile: "tracker-4.3-osc",
    source,
    channels: {
      emg: [{ device: "EMG", output: "Analog", component: "Ch1" }],
      pressure: [
        { device: "PressurePad", output: "Pressure", component: "P1" },
      ],
    },
    udp: {
      localAddress: "127.0.0.1",
      localPort: 0,
      remote: { address: "127.0.0.1" },
    },
    timeoutMs: 5000,
  });
  let sender,
    port,
    timer,
    stopped = false;
  const tick = async () => {
    if (stopped) return;
    try {
      await send(sender, port, specialPacket());
    } catch {}
    if (!stopped) timer = setTimeout(tick, 10);
  };
  return {
    tracker: {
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
