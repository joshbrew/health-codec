import { createSocket } from "node:dgram";
import { moticonUdpDeviceNode } from "health-codec-node/moticon";
import { moticonTextDevice } from "health-codec/local/moticon";
import { source, layout, bytes } from "./fixtures/moticon.mjs";
export function createDevices() {
  const base = moticonUdpDeviceNode(
    { force: true, profile: true },
    {
      source,
      layout,
      udp: {
        localAddress: "127.0.0.1",
        localPort: 0,
        remote: { address: "127.0.0.1" },
      },
    },
  );
  let sender;
  return {
    live: {
      device: {
        ...base,
        async setup(input, context) {
          const r = await base.setup(input, context);
          sender = createSocket("udp4");
          return r;
        },
        async getForce(request, context) {
          await new Promise((resolve, reject) =>
            sender.send(
              new TextEncoder().encode("12.5 120 -0"),
              base.api.udp().address().port,
              "127.0.0.1",
              (e) => (e ? reject(e) : resolve()),
            ),
          );
          return base.getForce(request, context);
        },
        async disconnect(context) {
          await base.disconnect(context);
          if (sender) await new Promise((r) => sender.close(r));
        },
      },
      setup: {},
    },
    recording: {
      device: moticonTextDevice(
        { pressure: true, events: true, profile: true },
        { source, open: bytes },
      ),
      setup: {},
    },
  };
}
