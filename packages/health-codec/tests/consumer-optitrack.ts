import { createHealthApi } from "../dist/api/index.js";
import {
  natNetDevice,
  natNetProfile,
  decodeNatNetDatagram,
  type NatNetQuaternion,
} from "../dist/local/optitrack.js";
import type { DatagramPort } from "../dist/local/datagrams.js";
declare const port: DatagramPort;
const options = {
  profile: natNetProfile,
  source: {
    targetUserId: "owner",
    connectionId: "session",
    deviceId: "motive",
    transport: "udp",
  },
  openDatagrams: () => port,
};
const board = createHealthApi({
  board: natNetDevice({
    ...options,
    channels: { emg: [{ kind: "device", id: 3, channel: 0 }] },
    metrics: ["activity", "events", "profile", "emg"],
  }),
}).device("board");
await board.start({});
const activity = await board.getActivity();
if (activity.status === "ok") {
  const q: NatNetQuaternion = activity.data.activity.rigidBodies[0].orientation;
  const ticks: bigint = activity.data.activity.transmitTicks;
  void [q, ticks];
}
const profile = await board.getProfile();
if (profile.status === "ok")
  for (const p of profile.data.profile)
    if (p.kind === "rigid-body") {
      const q: NatNetQuaternion = p.body.orientationOffset;
      void q;
    }
const signal = await board.getEmg();
if (signal.status === "ok") {
  const samples: Float32Array = signal.data.emg.channels[0].samples;
  void samples;
}
const raw: Uint8Array = (await board.api.connection().read()).packet.raw;
void raw;
const base = createHealthApi({ base: natNetDevice(options) }).device("base");
// @ts-expect-error Unbound sensor is unavailable.
base.getEmg();
// @ts-expect-error Model descriptions are explicitly selected,not part of passive frame readiness.
base.getProfile();
// @ts-expect-error Sole canonical native tools property.
board.specific;
// @ts-expect-error Exact profile is required.
decodeNatNetDatagram(new Uint8Array(), { profile: "natnet-4.5" });
