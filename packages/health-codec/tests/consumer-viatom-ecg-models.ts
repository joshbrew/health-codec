import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomEcgModel,
  viatomEcgModelDevice,
  type ViatomEcgModelOptions,
} from "../dist/local/viatom/ecg-models.js";
declare const options: ViatomEcgModelOptions<"DuoEK">;
const d = createHealthApi({
  board: viatomEcgModelDevice(
    { ecg: true, heartRate: true, profile: true },
    options,
  ),
}).device("board");
await d.start({});
const p = await d.getProfile();
if (p.status === "ok") {
  const model: "DuoEK" = p.data.profile.model,
    id: 8 = p.data.profile.sdkModelId,
    family: "er2" = p.data.profile.family;
  void [model, id, family];
}
const c = d.api.connection();
const model: "DuoEK" = c.metadata().model,
  id: 8 = c.metadata().sdkModelId;
void [model, id];
const live = await c.read(),
  files = await c.listFiles();
const values: Int16Array = live.data.wave.values;
void [values, files.raw.raw];
// @ts-expect-error ER2 does not have modern monitor mode control.
c.getMode();
// @ts-expect-error ER2 does not expose oxygen saturation.
viatomEcgModelDevice({ oxygenSaturation: true }, options);
// @ts-expect-error Only selected common getters exist.
d.getTemperature();
// @ts-expect-error Canonical native property only.
d.specific;
// @ts-expect-error Pulsebit uses a separate wire/session implementation.
createViatomEcgModel({ ...options, model: "Pulsebit" });
// @ts-expect-error Family is derived from the exact selected model.
createViatomEcgModel({ ...options, family: "er1" });
// @ts-expect-error Exact serial is required.
createViatomEcgModel({ ...options, expectedSerial: undefined });
declare const lepod: ViatomEcgModelOptions<"Lepod Pro">;
const monitor = createHealthApi({
  monitor: viatomEcgModelDevice(
    {
      ecg: true,
      oxygenSaturation: true,
      temperature: true,
      respiration: true,
      profile: true,
    },
    lepod,
  ),
}).device("monitor");
await monitor.start({});
const native = monitor.api.connection();
await native.getMode();
const selected: "Lepod Pro" = native.metadata().model,
  selectedId: 151 = native.metadata().sdkModelId;
void [selected, selectedId];
// @ts-expect-error SDK monitor listing is a no-op;no unsupported F1 method.
native.listFiles();
// @ts-expect-error Monitor decode policy replaces ER1/ER2 calibration.
createViatomEcgModel({ ...lepod, calibration: "native-counts" });
