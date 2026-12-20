import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomAp20,
  viatomAp20Device,
  type ViatomAp20Options,
  type ViatomAp20Frame,
} from "../dist/local/viatom/ap20.js";
declare const options: ViatomAp20Options;
const d = createHealthApi({
  ap: viatomAp20Device(
    { respiration: true, ppg: true, oxygenSaturation: true, profile: true },
    options,
  ),
}).device("ap");
await d.start({});
const r = await d.getRespiration();
if (r.status === "ok") {
  const data = r.data.respiration;
  if (data.kind === "breath-wave") {
    const word: number = data.flowRaw,
      bytes: Uint8Array = data.snoreBytes,
      unit: "native-count" = data.unit,
      index: number = data.startIndex;
    void [word, bytes, unit, index];
  } else {
    const signRaw: 0 | 1 = data.signRaw;
    void signRaw;
    const rate: number = data.respirationRate,
      sign: boolean = data.noBreathing,
      unit: "breaths/min" = data.unit;
    void [rate, sign, unit];
  }
  if (r.raw.kind === "ap20-data") {
    const frame: ViatomAp20Frame = r.raw.frame;
    const family: "ap20" = frame.family;
    void family;
  }
}
const p = await d.getPpg();
if (p.status === "ok") {
  const source: Uint8Array = p.data.ppg.sourceSamples,
    inverted: Uint8Array = p.data.ppg.sdkInvertedSamples;
  void [source, inverted];
}
const o = await d.getOxygenSaturation();
if (o.status === "ok") {
  const pulse: number = o.data.oxygenSaturation.parameters.pulseRate;
  void pulse;
}
const c = d.api.connection(),
  config = await c.getConfig(0),
  ack = await c.setStreaming("breathWave", true),
  info = await c.getInfo(),
  battery = await c.getBattery();
const setting:
  | "backlight"
  | "alarm-switch"
  | "spo2-low"
  | "pulse-low"
  | "pulse-high"
  | null = config.data.setting;
const stream:
  "oxygenParameters" | "oxygenWave" | "breathParameters" | "breathWave" =
  ack.data.stream;
const sdk: 41 | 100 = c.metadata().sdkModelId,
  encoding: "hex-nibble-text" = info.data.versionEncoding,
  word: number = battery.data.valueRaw;
void [setting, stream, sdk, encoding, word];
// @ts-expect-error No unselected getter.
d.getHeartRate();
// @ts-expect-error Native tools have one canonical property.
d.specific;
// @ts-expect-error No fabricated flow physical units.
const units: "L/min" = r.data.respiration.unit;
// @ts-expect-error Only five documented selectors.
c.getConfig(5);
// @ts-expect-error Stream names distinguish oxygen and nasal feeds.
c.setStreaming("wave", true);
// @ts-expect-error No unsupported history or clock API.
c.readHistory();
// @ts-expect-error Models are explicit,not marketing aliases.
createViatomAp20({ ...options, model: "AP20" });
// @ts-expect-error Both full native identity bodies are required.
createViatomAp20({ ...options, expectedSerialPayload: undefined });
// @ts-expect-error No unsupported temperature mapping.
viatomAp20Device({ temperature: true }, options);
