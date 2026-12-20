import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomPc100,
  viatomPc100Device,
  type ViatomPc100Options,
  type ViatomPc100Frame,
} from "../dist/local/viatom/pc100.js";
declare const options: ViatomPc100Options;
const d = createHealthApi({
  pc: viatomPc100Device(
    { bloodPressure: true, oxygenSaturation: true, ppg: true, profile: true },
    options,
  ),
}).device("pc");
await d.start({});
const b = await d.getBloodPressure();
if (b.status === "ok") {
  const value = b.data.bloodPressure;
  if (value.kind === "blood-pressure") {
    const sys: number = value.systolicRaw,
      flag: 0 | 1 = value.irregularPulseRaw,
      unit: "unestablished" = value.pressureUnit;
    void [sys, flag, unit];
  } else if (value.kind === "blood-pressure-error") {
    const code: number = value.codeRaw;
    void code;
  } else {
    const pressure: number = value.pressureRaw,
      signal: 0 | 1 = value.pulseSignal;
    void [pressure, signal];
  }
  if (b.raw.kind === "pc100-data") {
    const frame: ViatomPc100Frame = b.raw.frame;
    const state: number = frame.parameterRaw;
    void state;
  }
}
const native = d.api.connection(),
  info = await native.getInfo(),
  unit = await native.getBpUnit(),
  ack = await native.startBloodPressure();
await native.stopBloodPressure();
const model: 17 = info.sdkModelId,
  serial: string = info.nativeIdentity.serial,
  raw: number = unit.data.valueRaw,
  state: number = ack.data.stateRaw;
void [model, serial, raw, state];
const p = await d.getPpg();
if (p.status === "ok") {
  const bytes: Uint8Array = p.data.ppg.sourceSamples,
    index: number = p.data.ppg.startIndex;
  void [bytes, index];
}
const event = await native.read();
if (event?.data.kind === "module-result" && event.data.module === "glucose") {
  const type: 0 | 8 = event.data.sdkTypeRaw;
  void type;
}
// @ts-expect-error Native tools have one canonical property.
d.specific;
// @ts-expect-error Unselected HR getter absent.
d.getHeartRate();
// @ts-expect-error Auxiliary glucose has no established calibrated common route.
viatomPc100Device({ glucose: true }, options);
// @ts-expect-error No fabricated clock/history or calibration writer.
native.readHistory();
// @ts-expect-error Three full native pins required before controls.
createViatomPc100({ ...options, expectedNativeIdPayload: undefined });
// @ts-expect-error Exact profile,not inferred PC102 product aliases.
createViatomPc100({ ...options, profile: "pc102" });
