import { createHealthApi } from "../dist/api/index.js";
import {
  viatomLemDevice,
  createViatomLem,
  encodeViatomLemQuery,
  type ViatomLemOptions,
  type ViatomLemReading,
  type ViatomLemInfo,
  type ViatomLemMassageMode,
} from "../dist/local/viatom/lem.js";
declare const options: ViatomLemOptions;
const d = createHealthApi({
  massager: viatomLemDevice({ profile: true, events: true }, options),
}).device("massager");
await d.start({});
const p = await d.getProfile();
if (p.status === "ok") {
  const id: 27 = p.data.profile.sdkModelId,
    info: ViatomLemInfo = p.data.profile.info,
    mode: ViatomLemMassageMode | null = info.massageMode,
    time: 15 | 10 | 5 | null = info.configuredMinutes;
  void [id, mode, time];
}
const c = d.api.connection(),
  info: ViatomLemReading<ViatomLemInfo> = await c.getInfo(),
  raw: Uint8Array = info.frame.headerReservedRaw,
  heat: boolean = info.data.heatMode,
  battery: number = (await c.getBattery()).data.batteryRaw;
for (const r of await c.readBatch()) {
  if (r.data.kind === "setting" && r.data.field === "massageMode") {
    const mode: ViatomLemMassageMode | null = r.data.value;
    void mode;
  }
}
void [raw, heat, battery];
// @ts-expect-error Readonly baseline has no actuation setter.
c.setHeatMode(true);
// @ts-expect-error No arbitrary native writer.
encodeViatomLemQuery("massageMode");
// @ts-expect-error Not a PPG monitor.
d.getPpg();
// @ts-expect-error No source native serial report.
c.metadata().serial;
// @ts-expect-error One canonical native property.
d.specific;
// @ts-expect-error Explicit source profile required.
createViatomLem({ ...options, profile: "auto" });
