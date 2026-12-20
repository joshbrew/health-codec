import { dsiLslDevice } from "health-codec/local/dsi";
import {
  descriptor,
  batch,
  config,
  DsiTestConnection,
} from "./fixtures/dsi-source.mjs";
/** Original source in an actual acquisition module worker. No native backend is selected by this proof. */
export function createDevices() {
  const d = descriptor();
  return {
    board: {
      device: dsiLslDevice(config(d.id), {
        connect: (_input) => new DsiTestConnection(d, [batch(d), batch(d, 1)]),
      }),
      setup: {},
    },
  };
}
