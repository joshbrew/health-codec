import { pullDevice } from "health-codec/api/local";
import { createViatomEcgModel } from "health-codec/local/viatom/ecg-models";
import { configPeer } from "../../../health-codec/tests/fixtures/viatom-ecg-config.mjs";
/** Example explicit backend binding: expose only a readonly native config query through an authorized profile route. */
export function createDevices() {
  return Object.fromEntries(
    ["ER1", "ER2", "ER3", "Lepod"].map((model) => {
      const peer = configPeer(model),
        id = model.toLowerCase();
      return [
        id,
        {
          setup: {},
          device: pullDevice({
            id: "viatom-config:" + id,
            transport: "ble",
            connect: (_input, signal) =>
              createViatomEcgModel({ ...peer.options, signal }),
            routes: {
              profile: {
                read: async (c) => ({
                  metadata: c.metadata(),
                  config: await c.getConfig(),
                  mode: ["ER3", "Lepod"].includes(model)
                    ? await c.getMode()
                    : null,
                }),
                select: (r) => r,
              },
            },
          }),
        },
      ];
    }),
  );
}
