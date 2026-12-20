import {
  smartingLslSourceDevice,
  smartingLslMarkerSourceDevice,
} from "health-codec/local/smarting";
import {
  fixture,
  batch,
  markerFixture,
  markerBatch,
  Connection,
} from "./smarting-source.mjs";
export function createDevices(context) {
  return Object.fromEntries(
    ["float32", "double64", "string", "int32"].map((format) => {
      const markers = format === "string" || format === "int32";
      const { config, descriptor } = markers
        ? markerFixture(format)
        : fixture(format);
      const factory = markers
        ? smartingLslMarkerSourceDevice
        : smartingLslSourceDevice;
      return [
        format,
        {
          setup: {},
          device: factory(config, {
            connect: () => {
              const c = new Connection(
                descriptor,
                [0, 1, 2, 3, 4].map((n) =>
                  markers ? markerBatch(descriptor, n) : batch(descriptor, n),
                ),
              );
              c.source = context.source(format, "lsl");
              for (const b of c.batches) b.source = c.source;
              return c;
            },
          }),
        },
      ];
    }),
  );
}
