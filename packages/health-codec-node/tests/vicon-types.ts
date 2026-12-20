import { createHealthApi } from "health-codec/api";
import { viconOscUdpDevice } from "health-codec-node/vicon";
const board = createHealthApi({
  board: viconOscUdpDevice({
    profile: "tracker-4.3-osc",
    source: {
      targetUserId: "owner",
      connectionId: "session",
      deviceId: "tracker",
      transport: "udp",
    },
    udp: {
      localAddress: "127.0.0.1",
      localPort: 7000,
      remote: { address: "127.0.0.1" },
    },
    channels: {
      pressure: [
        { device: "PressurePad", output: "Pressure", component: "P1" },
      ],
    },
  }),
}).device("board");
await board.start({});
const r = await board.getPressure();
if (r.status === "ok") {
  const samples: Float32Array = r.data.pressure.channels[0].samples;
  const name: string = r.data.pressure.channels[0].component;
  void [samples, name];
}
const size: number = board.api.udp().stats().bufferedDatagrams;
void size;
// @ts-expect-error An unbound sensor is not available.
board.getEmg();
