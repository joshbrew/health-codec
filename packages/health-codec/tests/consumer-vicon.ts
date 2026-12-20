import { createHealthApi } from "../dist/api/index.js";
import {
  viconOscDevice,
  viconOscProfile,
  decodeViconOscDatagram,
  type ViconMatrix3,
} from "../dist/local/vicon.js";
import type { DatagramPort } from "../dist/local/datagrams.js";
declare const port: DatagramPort;
const options = {
  profile: viconOscProfile,
  source: {
    targetUserId: "owner",
    connectionId: "session",
    deviceId: "tracker",
    transport: "udp",
  },
  openDatagrams: () => port,
};
const board = createHealthApi({
  board: viconOscDevice({
    ...options,
    channels: { emg: [{ device: "EMG", output: "Analog", component: "Ch1" }] },
    metrics: ["activity", "emg", "events"],
  }),
}).device("board");
await board.start({});
const motion = await board.getActivity();
if (motion.status === "ok") {
  for (const r of motion.data.activity.records)
    if (r.kind === "segment") {
      const m: ViconMatrix3 = r.rotation;
      void m;
    }
  const raw: Uint8Array = motion.raw.packet.raw;
  void raw;
}
const signal = await board.getEmg();
if (signal.status === "ok") {
  const data: Float32Array = signal.data.emg.channels[0].samples;
  void data;
}
const native = await board.api.connection().read();
if (native.packet.frame.numberType === "h") {
  const exact: bigint = native.packet.frame.frameNumber;
  void exact;
}
const events = await board.getEvents();
if (events.status === "ok") {
  const done: boolean = events.data.events.done;
  void done;
}
const base = createHealthApi({ base: viconOscDevice(options) }).device("base");
// @ts-expect-error Unbound sensor is unavailable.
base.getEmg();
// @ts-expect-error Unselected common getter.
board.getPressure();
// @ts-expect-error Native tools have one canonical property.
board.specific;
// @ts-expect-error An explicit wire profile is required.
decodeViconOscDatagram(new Uint8Array(), {});
// @ts-expect-error Sensor access requires a declared channel binding.
viconOscDevice({ ...options, metrics: ["emg"] });
