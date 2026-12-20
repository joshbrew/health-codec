import { createHealthApi } from "health-codec/api";
import { mvnWireProfile, type MvnVector3 } from "health-codec/local/xsens";
import { mvnUdpDevice } from "health-codec-node/xsens";
const board = createHealthApi({
  board: mvnUdpDevice({
    profile: mvnWireProfile,
    characterId: 7,
    source: {
      targetUserId: "owner",
      connectionId: "session",
      deviceId: "selected",
      transport: "udp",
    },
    udp: {
      localAddress: "127.0.0.1",
      localPort: 9763,
      remote: { address: "127.0.0.1" },
    },
    metrics: ["activity", "magnetometer"],
  }),
}).device("board");
await board.start({});
const r = await board.getMagnetometer();
if (r.status === "ok") {
  const v: MvnVector3 = r.data.magnetometer.readings[0].values;
  const fragment: number = r.raw.packet.header.fragmentIndex;
  void [v, fragment];
}
const address: string = board.api.udp().address().address;
const stats: number = board.api.udp().stats().bufferedDatagrams;
void [address, stats];
// @ts-expect-error Only explicitly selected metrics are available.
board.getEeg();
// @ts-expect-error No alias for native tools.
board.specific;
