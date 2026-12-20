import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomOxyModel,
  viatomOxyModelDevice,
  type ViatomOxyModelOptions,
} from "../dist/local/viatom/oxy-models.js";
import {
  createViatomFe60,
  type ViatomFe60Options,
} from "../dist/local/viatom/oxy-fe60.js";
import {
  createViatomOxy2Model,
  viatomOxy2AutomaticDevice,
  type ViatomOxy2ModelOptions,
  type ViatomOxy2AutomaticOptions,
} from "../dist/local/viatom/oxy2-models.js";
declare const classic: ViatomOxyModelOptions<"O2NCI">;
const ring = createViatomOxyModel(classic),
  id: 48 = ring.metadata().sdkModelId;
void id;
const c = createHealthApi({
  ring: viatomOxyModelDevice({ ppg: "raw-optical", profile: true }, classic),
}).device("ring");
const result = await c.getProfile();
if (result.status === "ok") {
  const name: "O2NCI" = result.data.profile.model;
  void name;
}
declare const radio: ViatomFe60Options<"O2R WAVE">;
const fe60 = createViatomFe60(radio),
  feId: 222 = fe60.metadata().sdkModelId;
void feId;
declare const modern: ViatomOxy2ModelOptions<"O2RMed S">;
const oxy = createViatomOxy2Model(modern),
  oxId: 227 = oxy.metadata().sdkModelId;
void oxId;
const raw = await oxy.getRawPpg(),
  command: 5 = raw.data.command;
void command;
declare const automatic: ViatomOxy2AutomaticOptions<"SHQO2Pro">;
const a = createHealthApi({
  ring: viatomOxy2AutomaticDevice(
    { sleep: true, accelerometer: true, profile: true },
    automatic,
  ),
}).device("ring");
const ax = a.api.connection(),
  autoId: 180 = ax.metadata().sdkModelId;
void autoId;
// @ts-expect-error Exact native label is O2NCI,not the SDK constant's suffix.
createViatomOxyModel({ ...classic, model: "RingO2" });
// @ts-expect-error Canonical public model is O2,not CheckO2.
createViatomOxyModel({ ...classic, model: "CheckO2" });
// @ts-expect-error Bluetooth label includes the hyphen.
createViatomOxyModel({ ...classic, model: "AI S100" });
// @ts-expect-error OxyII labels cannot use the classic facade.
createViatomOxyModel({ ...classic, model: "S8-AW" });
// @ts-expect-error One exact public label;no hyphen alias.
createViatomOxy2Model({ ...modern, model: "O2Ring-S" });
// @ts-expect-error Only selected getters appear.
a.getPpg();
