import { createHealthApi } from "../dist/api/index.js";
import {
  viatomPc60Device,
  createViatomPc60,
  type ViatomPc60Options,
} from "../dist/local/viatom/pc60.js";
declare const options: ViatomPc60Options;
const device = createHealthApi({
  oximeter: viatomPc60Device(
    {
      oxygenSaturation: true,
      heartRate: true,
      ppg: true,
      events: true,
      profile: true,
    },
    options,
  ),
}).device("oximeter");
await device.start({});
const oxygen = await device.getOxygenSaturation();
if (oxygen.status === "ok") {
  const values: Uint8Array = oxygen.data.oxygenSaturation.values;
  const pi: number =
    oxygen.data.oxygenSaturation.parameters.perfusionIndexPercent;
  const raw: Uint8Array =
    oxygen.raw.kind === "pc60-data" ? oxygen.raw.frame.raw : new Uint8Array();
  void [values, pi, raw];
}
const ppg = await device.getPpg();
if (ppg.status === "ok") {
  const full: Uint8Array = ppg.data.ppg.sourceSamples;
  const nominal: 50 = ppg.data.ppg.documentedNominalRateHz;
  const continuity: "not-established" = ppg.data.ppg.continuity;
  void [full, nominal, continuity];
}
const native = device.api.connection();
const branch = await native.getBranch();
const bytes: Uint8Array = branch.data.raw;
const serial = await native.getSerial();
const kind: "serial" = serial.data.kind;
const ack = await native.setStreaming("wave", true);
const name: "parameters" | "wave" = ack.data.stream;
const heartbeat = await native.heartbeat();
const beat: "heartbeat" = heartbeat.data.kind;
void [bytes, kind, name, beat];
const selected = createHealthApi({
  d: viatomPc60Device({ ppg: true }, options),
}).device("d");
// @ts-expect-error Unselected getters are absent.
selected.getHeartRate();
// @ts-expect-error No unsupported history/ECG promise.
device.getEcg();
// @ts-expect-error One canonical native API.
device.specific;
const { model, expectedSerialPayload, ...base } = options;
void [model, expectedSerialPayload];
// @ts-expect-error F0 models require exact serial bytes.
createViatomPc60({ ...base, model: "PC-60FW" });
// @ts-expect-error0F models have no established serial query.
createViatomPc60({
  ...base,
  model: "PC-60NW",
  expectedSerialPayload: new Uint8Array(2),
});
