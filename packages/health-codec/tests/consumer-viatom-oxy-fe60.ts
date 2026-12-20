import { createHealthApi } from "../dist/api/index.js";
import {
  viatomFe60Device,
  createViatomFe60,
  type ViatomFe60Options,
} from "../dist/local/viatom/oxy-fe60.js";
import {
  createViatomOxyModel,
  type ViatomOxyModelOptions,
} from "../dist/local/viatom/oxy-models.js";
declare const options: ViatomFe60Options<"OxyU SE">;
const d = createHealthApi({
  ox: viatomFe60Device(
    { ppg: "raw-optical", heartRate: true, profile: true },
    options,
  ),
}).device("ox");
await d.start({});
const c = d.api.connection(),
  m = c.metadata();
const model: "OxyU SE" = m.model,
  id: 225 = m.sdkModelId,
  radio: "fe60" = m.radio,
  transport: 1 = m.sdkTransportType,
  profile: "oxy-classic-fe60-sdk139" = m.profile;
void [model, id, radio, transport, profile];
const raw = await c.getRawPpg();
if (raw.data.kind === "samples") {
  const ir: Uint32Array = raw.data.infrared;
  void ir;
}
const files = await c.listFiles();
const native: Uint8Array = files.raw.raw;
void native;
const alternate = createViatomFe60({ ...options, model: "O2RingF" });
const otherId: 203 = alternate.metadata().sdkModelId;
void otherId;
declare const standard: ViatomOxyModelOptions<"MT PO4">;
const other = createViatomOxyModel(standard);
const mtId: 243 = other.metadata().sdkModelId;
void mtId;
// @ts-expect-error A5 O2Ring SF is not a selected classic model alias.
createViatomFe60({ ...options, model: "O2Ring SF" });
// @ts-expect-error Standard14839 profile is a separate explicit selection.
createViatomFe60({ ...options, profile: "oxy-classic-models-sdk139" });
// @ts-expect-error No OxyII config getter on classic FE60.
c.getConfig();
// @ts-expect-error Unselected getter absent.
d.getSleep();
// @ts-expect-error Stable classic identity pins are required.
createViatomFe60({ ...options, expectedInfo: undefined });
