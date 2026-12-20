import { createHealthApi } from "../dist/api/index.js";
import {
  viatomVentilatorDevice,
  viatomVentilatorStatisticsDevice,
  viatomVentilatorAccess,
  type ViatomVentilatorOptions,
  type ViatomVentilatorParameters,
} from "../dist/local/viatom/ventilator.js";
declare const options: ViatomVentilatorOptions<"R21">;
const d = createHealthApi({
  vent: viatomVentilatorDevice(
    {
      respiration: true,
      heartRate: true,
      oxygenSaturation: true,
      events: true,
      profile: true,
    },
    options,
  ),
}).device("vent");
await d.start({});
const r = await d.getRespiration();
if (r.status === "ok") {
  const p: ViatomVentilatorParameters = r.data.respiration,
    words: Uint16Array = p.words,
    pressureUnit: "device-setting-required" = p.pressureUnit;
  void [words, pressureUnit];
}
const native = d.api.connection(),
  id: 115 = native.metadata().sdkModelId,
  model: "R21" = native.metadata().model,
  state = await native.getRtState(),
  flag: boolean = state.data.ventilated;
void [id, model, flag];
for (const r of await native.readBatch()) {
  if (r.data.kind === "realtime") {
    const pressure: Int16Array = r.data.pressureRaw,
      sdk: Float32Array = r.data.pressureSdk,
      rate: null = r.data.sampleRateHz;
    void [pressure, sdk, rate];
  }
  if (r.data.kind === "event") {
    const t: number = r.data.deviceTimestampRaw;
    void t;
  }
}
// @ts-expect-error No therapy/ventilation actuation.
native.ventilationSwitch(true);
const info = (await native.getInfo()).data,
  serial: string | null = info.serial.value,
  capped: boolean = info.serialLengthCapped,
  protocol: string = info.sdkProtocolVersion,
  civilYear: number = info.calendar.year,
  version: string = (await native.getVersionInfo()).data.algorithmVersion,
  unit: "cmH2O" | "hPa" | null = (await native.getSystemSetting()).data
    .pressureUnit,
  ipr: number = (await native.getMeasureSetting()).data.pressureReduce.iprRaw,
  inhaleMax: number = (await native.getVentilationSetting()).data.values
    .inhaleDurationMax,
  tidalLow: number = (await native.getWarningSetting()).data.tidalVolumeLowRaw;
void [
  serial,
  capped,
  protocol,
  civilYear,
  version,
  unit,
  ipr,
  inhaleMax,
  tidalLow,
];
// @ts-expect-error Read-only settings have no setter.
native.setSystemSetting({ pressureUnit: "hPa" });
// @ts-expect-error No unselected waveform sensor getter.
d.getPpg();
// @ts-expect-error One canonical native property.
d.specific;
const list = await native.getFileList({ startTimeRaw: 0, recordType: 1 }),
  rowTime: number = list.data.records[0].measureTimeRaw;
const stored = await native.readStatisticsFile("20261030_day.stat"),
  unsigned: Uint32Array = stored.data.metrics.hr.raw,
  signed: Int32Array = stored.data.metrics.hr.sdkValues,
  float: Float32Array = stored.data.metrics.pressure.sdkValues,
  exact: Float64Array = stored.data.metrics.ie.values;
void [rowTime, unsigned, signed, float, exact];
// @ts-expect-error Directory type is explicit daily/single.
native.getFileList({ startTimeRaw: 0, recordType: 0 });
const summaryDevice = createHealthApi({
  stored: viatomVentilatorStatisticsDevice(
    { respiration: true, heartRate: true },
    { native: { ...options, fileName: "20261030_day.stat" } },
  ),
}).device("stored");
await summaryDevice.start({});
const hr = await summaryDevice.getHeartRate();
if (hr.status === "ok") {
  const aggregate: "aggregate-report-slot" = hr.data.heartRate.representation;
  void aggregate;
}
const modelHint: "R21" | undefined =
  summaryDevice.api.connection().acquisition?.metadata.model;
void modelHint;
// @ts-expect-error No unselected getter on the finite summary handle.
summaryDevice.getOxygenSaturation();
const gate: "requires-session-contract" =
  native.metadata().security.encryptedSession.status;
const noCrypto: false = viatomVentilatorAccess.encryptedSession.implemented;
void [gate, noCrypto];
// @ts-expect-error No encrypted-authentication method on a plaintext connection.
native.authenticate({});
