import { neuroelectricsLslSourceDevice } from "health-codec/local/neuroelectrics/lsl";
import { fixture, batch, Connection } from "./neuroelectrics-lsl-source.mjs";
export function createDevices(context) {
  return Object.fromEntries(
    ["eeg", "accelerometer", "events", "quality"].map((kind) => {
      const { config, descriptor } = fixture(kind);
      return [
        kind,
        {
          setup: {},
          device: neuroelectricsLslSourceDevice(config, {
            connect: () => {
              const c = new Connection(descriptor, [batch(descriptor)]);
              c.source = context.source(kind, "lsl");
              c.batches[0].source = c.source;
              return c;
            },
          }),
        },
      ];
    }),
  );
}
