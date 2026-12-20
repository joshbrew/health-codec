import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomPc300,
  viatomPc300Device,
  viatomPc300Profiles,
  type ViatomPc300Options,
  type ViatomPc300Model,
  type ViatomPc300SdkModelId,
} from "../dist/local/viatom/pc300.js";
declare const options: ViatomPc300Options;
const ble = createViatomPc300({ ...options, model: "PC-200-BLE" }),
  cmi = createViatomPc300({ ...options, model: "CMI_PC303" }),
  pc = createViatomPc300({ ...options, model: "PC-200" }),
  qc = createViatomPc300({ ...options, model: "QC-200" }),
  dual = createViatomPc300({ ...options, model: "DUAL-SPP" });
const b: 104 = ble.metadata().sdkModelId,
  c: 122 = cmi.metadata().sdkModelId,
  p: 186 = pc.metadata().sdkModelId,
  q: 187 = qc.metadata().sdkModelId,
  s: 191 = dual.metadata().sdkModelId;
const pcLabel: "PC-200" = pc.metadata().model,
  dualInfo: 191 = (await dual.getInfo()).sdkModelId;
const d = createHealthApi({
  monitor: viatomPc300Device(
    { ecg: true, profile: true },
    { ...options, model: "QC-200" },
  ),
}).device("monitor");
await d.start({});
const r = await d.getProfile();
if (r.status === "ok") {
  const label: "QC-200" = r.data.profile.model,
    id: 187 = r.data.profile.sdkModelId;
  void [label, id];
}
const nativeId: 187 = d.api.connection().metadata().sdkModelId;
type Models = keyof typeof viatomPc300Profiles;
const model: ViatomPc300Model = "CMI_PC303" satisfies Models;
const derived: ViatomPc300SdkModelId<"CMI_PC303"> = 122;
void [b, c, p, q, s, pcLabel, dualInfo, nativeId, model, derived];
// @ts-expect-error A selected QC profile cannot acquire the PC200 SDK ID in its hints.
const wrong: 186 = qc.metadata().sdkModelId;
// @ts-expect-error No native measurement availability/Classic SPP guarantee inferred from marketing name.
dual.metadata().classicSpp;
// @ts-expect-error Exact canonical selection only,no legacy spelling aliases.
createViatomPc300({ ...options, model: "PC200" });
// @ts-expect-error Unselected getters stay absent.
d.getTemperature();
// @ts-expect-error Only reviewed finite native controls exist.
d.api.connection().setGlucometerType(1);
