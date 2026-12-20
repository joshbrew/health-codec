import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomSp20,
  viatomSp20Device,
  type ViatomSp20Options,
  type ViatomSp20Model,
  type ViatomSp20Frame,
} from "../dist/local/viatom/sp20.js";
declare const options: ViatomSp20Options;
const d = createHealthApi({
  ox: viatomSp20Device(
    {
      oxygenSaturation: true,
      ppg: true,
      temperature: true,
      events: true,
      profile: true,
    },
    options,
  ),
}).device("ox");
await d.start({});
const o = await d.getOxygenSaturation();
if (o.status === "ok") {
  const check: boolean = o.data.oxygenSaturation.parameters.checkProbe;
  const bits: number = o.data.oxygenSaturation.parameters.statusQuarterRaw;
  if (o.raw.kind === "sp20-data") {
    const f: ViatomSp20Frame = o.raw.frame;
    const family: "sp20" = f.family;
    void family;
  }
  void [check, bits];
}
const t = await d.getTemperature();
if (t.status === "ok") {
  const unit: "°C" | "°F" = t.data.temperature.unit;
  const result: "normal" | "low" | "high" | null = t.data.temperature.result;
  const value: number = t.data.temperature.valueRaw;
  void [unit, result, value];
}
const c = d.api.connection(),
  config = await c.getConfig(2),
  battery = await c.getBattery(),
  info = await c.getInfo();
const expected: "hex-nibble-text" = info.data.versionEncoding;
const format: "f0" = info.data.format;
const native: number = config.data.typeRaw,
  word: number = battery.data.valueRaw;
void [expected, format, native, word];
const p = await d.getProfile();
if (p.status === "ok") {
  const model: ViatomSp20Model = p.data.profile.model;
  void model;
}
// @ts-expect-error Selected common methods only.
d.getHeartRate();
// @ts-expect-error Native tools have one canonical property.
d.specific;
// @ts-expect-error Only documented native threshold selectors2/3/4.
c.getConfig(1);
// @ts-expect-error No unreviewed history API.
c.readFile("history");
// @ts-expect-error No heartbeat contract is established for SP20.
c.heartbeat();
// @ts-expect-error Complete native serial reply pin required.
createViatomSp20({ ...options, expectedSerialPayload: undefined });
// @ts-expect-error OxySmart is a different model/payload policy.
createViatomSp20({ ...options, model: "OxySmart" });
