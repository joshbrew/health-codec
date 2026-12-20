import { mentalabLslDevice } from "health-codec/local/mentalab";
import {
  config,
  descriptor,
  batch,
  MentalabTestConnection,
} from "./fixtures/mentalab-source.mjs";
export function createDevices() {
  return Object.fromEntries(
    ["exg", "orientation", "markers"].map((kind) => {
      const c = config(kind),
        d = descriptor(c);
      return [
        kind,
        {
          device: mentalabLslDevice(c, {
            connect: () =>
              new MentalabTestConnection(
                d,
                Array.from({ length: 4 }, (_, i) => batch(d, i)),
              ),
          }),
          setup: {},
        },
      ];
    }),
  );
}
