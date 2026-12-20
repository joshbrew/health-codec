import {
  datexDevice,
  openDatexSession,
  createDatexFramer,
  decodeDatexRequest,
} from "health-codec/clinical/datex";
import { duplex, activeOptions } from "./datex-active-fixture.mjs";
import {
  serial,
  join,
  record,
  physiologicalRecord,
} from "./datex-feed-fixture.mjs";
export function createDevices(context) {
  const forced = new URL(import.meta.url).searchParams.has("forced");
  const startupFailure = new URL(import.meta.url).searchParams.has(
    "startup-failure",
  );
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
        },
        {
          connect: async (_input, signal) => {
            const f = duplex(
              [join(serial(physiologicalRecord()), serial(record()))],
              {
                write: (bytes, i) => {
                  const frame = createDatexFramer({
                      profile: "datex-dri-40byte",
                    }).push(bytes)[0],
                    request = decodeDatexRequest(frame.record.raw, {
                      profile: "datex-dri-40byte",
                    });
                  if (i === 0 && request.intervalSeconds !== 5)
                    throw Error("host plan overridden");
                  if ((forced && i === 2) || startupFailure)
                    throw Error("unconfirmed stop/startup");
                },
              },
            );
            return openDatexSession(
              activeOptions(f, {
                signal,
                source: context.source("monitor", "datex-reviewed-serial"),
              }),
            );
          },
        },
      ),
    },
  };
}
