import { datexDevice, openDatexFeed } from "health-codec/clinical/datex";
import {
  bytePort,
  feedOptions,
  physiologicalRecord,
  record,
  serial,
  join,
} from "./datex-feed-fixture.mjs";
export function createDevices(context) {
  return {
    monitor: {
      setup: {},
      device: datexDevice(
        {
          profile: true,
          heartRate: {
            kind: "numeric",
            class: "basic",
            group: "ecg",
            fields: ["hr"],
          },
          ppg: { kind: "waveform", names: ["PLETH"] },
          activity: true,
        },
        {
          connect: (_input, signal) => {
            const f = bytePort([
              join(serial(physiologicalRecord()), serial(record())),
            ]);
            return openDatexFeed({
              ...feedOptions,
              source: context.source("monitor", "datex-authorized-serial"),
              signal,
              openPort: () => f.port,
            });
          },
        },
      ),
    },
  };
}
