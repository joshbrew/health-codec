import { createHealthApi } from "health-codec/api";
import { natNetUdpDevice } from "health-codec-node/optitrack";
const board = createHealthApi({
  board: natNetUdpDevice({
    profile: "natnet-4.2",
    source: {
      targetUserId: "owner",
      connectionId: "session",
      deviceId: "motive",
      transport: "udp",
    },
    channels: { emg: [{ kind: "device", id: 3, channel: 0 }] },
    udp: {
      localAddress: "0.0.0.0",
      localPort: 1511,
      remote: { address: "192.0.2.10" },
      multicast: { group: "239.255.42.99", interfaceAddress: "192.0.2.20" },
    },
  }),
}).device("board");
await board.start({});
const r = await board.getEmg();
if (r.status === "ok") {
  const samples: Float32Array = r.data.emg.channels[0].samples;
  void samples;
}
const packets: number = board.api.udp().stats().bufferedDatagrams;
void packets;
// @ts-expect-error No unbound sensor getter.
board.getEcg();
// @ts-expect-error Native tools are exclusively .api.
board.specific;
