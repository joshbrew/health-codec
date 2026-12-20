import { randomUUID } from "node:crypto";
import { createHealthApi, consumeHealthStream } from "health-codec/api";
import { intellivueUdpDevice } from "health-codec-node/intellivue";
const address = process.env.HEALTH_CODEC_INTELLIVUE_PEER,
  owner = process.env.HEALTH_CODEC_OWNER;
if (!address || !owner)
  throw new Error(
    "Set HEALTH_CODEC_INTELLIVUE_PEER to an authorized monitor IP and HEALTH_CODEC_OWNER to the host-authorized owner ID",
  );
const health = createHealthApi({
  monitor: intellivueUdpDevice(
    { heartRate: { kind: "numeric", physioIds: [0x4182] }, profile: true },
    {
      mode: "active-read-only",
      source: {
        targetUserId: owner,
        connectionId: randomUUID(),
        deviceId: "selected-monitor",
        transport: "udp",
      },
      association: {
        profile: "philips-data-export-2015-08",
        minPollPeriodTicks125us: 8000,
        receiveMtu: 1364,
        transmitMtu: 1364,
      },
      polls: [
        { kind: "single", objectType: "numerics", attributeGroup: 0x0803 },
      ],
      resultClock: { kind: "client-monotonic" },
      udp: {
        localAddress: process.env.HEALTH_CODEC_LOCAL_IP ?? "0.0.0.0",
        localPort: 0,
        remote: {
          address,
          port: Number(process.env.HEALTH_CODEC_INTELLIVUE_PORT ?? 24105),
        },
      },
    },
  ),
});
try {
  const monitor = await health.start("monitor", {});
  await consumeHealthStream(monitor.stream("heartRate"), (reading) => {
    console.log(
      reading.status === "ok"
        ? reading.data.heartRate.records.map((r) => ({
            physioId: r.value.physioId,
            unitCode: r.value.unitCode,
            value: r.value.value,
            state: r.value.state.raw,
          }))
        : reading.status,
    );
    return false;
  });
} finally {
  await health.close();
}
