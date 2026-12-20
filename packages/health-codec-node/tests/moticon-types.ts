import { createHealthApi } from "health-codec/api";
import { moticonUdpDeviceNode } from "health-codec-node/moticon";
const base = moticonUdpDeviceNode(
  { force: true, profile: true },
  {
    source: {
      targetUserId: "u",
      connectionId: "c",
      deviceId: "d",
      transport: "udp",
    },
    layout: {
      profile: "opengo-desktop-udp-text",
      clock: { unit: "native-unspecified", clockId: "desktop" },
      columns: [
        { label: "time", unit: "native-unspecified", kind: "time" },
        { label: "left total_force", unit: "N", kind: "force" },
      ],
    },
    udp: {
      localAddress: "127.0.0.1",
      localPort: 0,
      remote: { address: "127.0.0.1" },
    },
  },
);
const d = createHealthApi({ d: base }).device("d");
async function use() {
  await d.start({});
  const r = await d.getForce();
  if (r.status === "ok") {
    const n: Float64Array = r.data.force.channels[0].values;
    const raw: Uint8Array | undefined = r.raw.batch.rawDatagram;
    void [n, raw];
  }
  const count: number = d.api.udp().stats().received;
  void count;
  // @ts-expect-error selected handle has no EEG
  d.getEeg();
  await d.disconnect();
}
void use;
