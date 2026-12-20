import {
  intellivueDevice,
  openIntellivueFeed,
} from "health-codec/clinical/intellivue";
import { feedOptions, packetPort, packet } from "./intellivue-feed-fixture.mjs";
import {
  attributePacket,
  attr,
  metadataWire,
} from "./intellivue-metadata-fixture.mjs";
export function createDevices(context) {
  return {
    monitor: {
      setup: {},
      device: intellivueDevice(
        {
          heartRate: { kind: "numeric", physioIds: [0x4182] },
          events: { kind: "attributes", attributeIds: [0x0902] },
          profile: true,
          activity: true,
        },
        {
          connect: (_input, signal) => {
            const f = packetPort([
              packet(),
              attributePacket(attr(0x0902, metadataWire("alarms"))),
            ]);
            return openIntellivueFeed({
              ...feedOptions,
              source: context.source("monitor", "authorized-packets"),
              signal,
              openDatagrams: () => f.port,
            });
          },
        },
      ),
    },
  };
}
