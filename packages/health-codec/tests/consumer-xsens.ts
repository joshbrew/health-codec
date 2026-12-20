import { createHealthApi } from "../dist/api/index.js";
import {
  mvnDevice,
  connectMvn,
  decodeMvnDatagram,
  mvnWireProfile,
  type MvnVector3,
} from "../dist/local/xsens.js";
import type { DatagramPort } from "../dist/local/datagrams.js";
declare const port: DatagramPort;
const options = {
  profile: mvnWireProfile,
  characterId: 7,
  source: {
    targetUserId: "owner",
    connectionId: "session",
    deviceId: "selected",
    transport: "udp",
  },
  openDatagrams: () => port,
};
const board = createHealthApi({
  board: mvnDevice({
    ...options,
    metrics: ["activity", "accelerometer", "profile", "events"],
  }),
}).device("board");
await board.start({});
const reading = await board.getActivity();
if (reading.status === "ok" && reading.data.activity.kind === "quaternion") {
  const q: readonly [number, number, number, number] =
    reading.data.activity.segments[0].orientation;
  const raw: Uint8Array = reading.raw.packet.raw;
  void [q, raw];
}
const motion = await board.getAccelerometer();
if (motion.status === "ok") {
  const xyz: MvnVector3 = motion.data.accelerometer.readings[0].values;
  const unit: "native-unspecified" = motion.data.accelerometer.readings[0].unit;
  void [xyz, unit];
}
const event = await board.getEvents();
if (event.status === "ok") {
  const done: boolean = event.data.events.done;
  const id: string = event.raw.clockId;
  void [done, id];
}
const connection = board.api.connection();
const packet = (await connection.read()).packet;
if (packet.data.kind === "trackers") {
  const xyz: MvnVector3 = packet.data.trackers[0].magneticField;
  void xyz;
}
// @ts-expect-error Unselected common getter.
board.getGyroscope();
// @ts-expect-error Sole canonical native tools property is .api.
board.specific;
// @ts-expect-error Raw acquisition needs an explicit checked wire profile.
decodeMvnDatagram(new Uint8Array(), {});
// @ts-expect-error Unknown motion field cannot masquerade as a verified output.
packet.data.position;
const native = await connectMvn(options);
await native.close();
