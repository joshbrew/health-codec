import { viatomEcgModelDevice } from "health-codec/local/viatom/ecg-models";
import { axisPeer } from "../../../health-codec/tests/fixtures/viatom-ecg-axis.mjs";
import { ecgModelPeer } from "../../../health-codec/tests/fixtures/viatom-ecg-models.mjs";
export function createDevices() {
  return Object.fromEntries(
    [
      ["lepu-er1", "LEPU ER1"],
      ["cmtouch", "CMTouch"],
      ["lepu-er2", "LEPU-ER2"],
      ["ezy-hb-01", "EZY-HB-01"],
      ["m12", "M12"],
      ["m5", "M5"],
    ].map(([id, model]) => {
      const p = model === "LEPU ER1" ? axisPeer(model) : ecgModelPeer(model);
      return [
        id,
        {
          device: viatomEcgModelDevice(
            {
              ecg: true,
              profile: true,
              ...(model === "LEPU ER1" ? { accelerometer: true } : {}),
            },
            p.options,
          ),
          setup: {},
        },
      ];
    }),
  );
}
