import { createHealthApi } from "../dist/api/index.js";
import {
  viatomAirBpDevice,
  createViatomAirBp,
  type ViatomAirBpOptions,
} from "../dist/local/viatom/airbp.js";
declare const options: ViatomAirBpOptions;
const device = createHealthApi({
  cuff: viatomAirBpDevice(
    {
      pressure: true,
      bloodPressure: true,
      heartRate: true,
      events: true,
      profile: true,
    },
    options,
  ),
}).device("cuff");
await device.start({});
const r = await device.getBloodPressure();
if (r.status === "ok") {
  const sys: number = r.data.bloodPressure.systolicRaw;
  const basis: "device-civil" = r.data.bloodPressure.clockBasis;
  if (r.raw.kind === "airbp-live" && r.raw.data.kind === "result") {
    const code: number = r.raw.data.stateCodeRaw;
    void code;
  }
  void [sys, basis];
}
const pressure = await device.getPressure();
if (pressure.status === "ok") {
  const value: number = pressure.data.pressure.valueMmHg;
  const unit: "mmHg" = pressure.data.pressure.unit;
  void [value, unit];
}
const config = await device.api.connection().getConfig();
const unsigned: number = config.data.previousCalibrationZeroRaw;
const battery = await device.api.connection().getBattery();
const unknown: number = battery.data.percentRaw;
const native = createViatomAirBp(options);
await native.ready;
const reading = await native.read();
if (reading?.data.kind === "state") {
  const state: string | null = reading.data.state;
  void state;
}
// @ts-expect-error No invented stored history API.
native.readFile("guess");
// @ts-expect-error Measurement/control writes are not silently offered as getters.
native.startMeasurement();
// @ts-expect-error AirBP has no EEG getter.
device.getEeg();
const bpOnly = createHealthApi({
  d: viatomAirBpDevice({ bloodPressure: true }, options),
}).device("d");
// @ts-expect-error Unselected methods are absent from hints.
bpOnly.getHeartRate();
// @ts-expect-error One canonical native tools property.
device.specific;
void [unsigned, unknown];
