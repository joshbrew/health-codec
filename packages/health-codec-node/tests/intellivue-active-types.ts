import { createHealthApi } from "health-codec/api";
import {
  intellivueUdpDevice,
  type IntellivueUdpOptions,
} from "health-codec-node/intellivue";
declare const options: IntellivueUdpOptions;
const health = createHealthApi({
    monitor: intellivueUdpDevice(
      { heartRate: { kind: "numeric", physioIds: [0x4182] }, profile: true },
      options,
    ),
  }),
  d = health.device("monitor");
void health.start("monitor", {});
const peerPort: number | undefined = d.api.udp().address?.port;
void peerPort;
const pending: number = d.api.connection().stats().requests;
void pending;
void d.getHeartRate().then((r) => {
  if (r.status === "ok") {
    const values: number | null = r.data.heartRate.records[0].value.value.value;
    void values;
  }
});
void d.api.lastCloseResult?.associationReleased;
// @ts-expect-error Remote/user startup cannot replace host UDP/source selections.
void d.start({ peer: { address: "127.0.0.1", port: 1 } });
// @ts-expect-error Diagnostics do not expose arbitrary datagram writes.
d.api.udp().write(new Uint8Array());
// @ts-expect-error No Set command is granted by a read-only monitor handle.
void d.command("set", {});
