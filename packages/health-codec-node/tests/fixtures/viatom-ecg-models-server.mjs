import { viatomEcgModelDevice } from "health-codec/local/viatom/ecg-models";
import { ecgModelPeer } from "../../../health-codec/tests/fixtures/viatom-ecg-models.mjs";
export function createDevices() {
  return Object.fromEntries(
    [
      ["er1s", "ER1S"],
      ["hhm1", "HHM1"],
      ["duoek", "DuoEK"],
      ["hhm3", "HHM3"],
      ["er3", "ER3"],
      ["lepod-pro", "Lepod Pro"],
    ].map(([id, model]) => {
      const p = ecgModelPeer(model),
        monitor = model === "ER3" || model === "Lepod Pro";
      return [
        id,
        {
          device: viatomEcgModelDevice(
            {
              ecg: true,
              heartRate: true,
              profile: true,
              ...(monitor
                ? {
                    oxygenSaturation: true,
                    temperature: true,
                    respiration: true,
                  }
                : {}),
            },
            p.options,
          ),
          setup: {},
        },
      ];
    }),
  );
}
