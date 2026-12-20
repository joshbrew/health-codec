import { createHealthApi } from "../dist/api/index.js";
import {
  phidgetDevice,
  type PhidgetSdk,
  type PhidgetChannel,
  type PhidgetOptions,
  type PhidgetScalarSignal,
} from "../dist/local/phidgets.js";
declare const sdk: PhidgetSdk<"VoltageInput"> & {
  VoltageInput: new () => PhidgetChannel & { nativeVoltageTool(): number };
};
declare const host: Omit<PhidgetOptions<"VoltageInput", typeof sdk>, "signal">;
const d = createHealthApi({
  embd: phidgetDevice(
    "VoltageInput",
    {
      profile: true,
      activity: true,
      force: {
        from: "voltage",
        unit: "N",
        calibration: { zero: 0, scale: 2000 },
      },
    },
    host,
  ),
}).device("embd");
const f = await d.getForce();
if (f.status === "ok") {
  const signal: PhidgetScalarSignal = f.data.force;
  const values: Float64Array = signal.values,
    volts: Float64Array = signal.nativeValues;
  for (const e of f.raw.events)
    if (e.event === "voltage") {
      const v: number = e.args[0];
      void v;
    }
  void [values, volts];
}
const native: number = d.api.connection().nativeChannel().nativeVoltageTool();
void native;
// @ts-expect-error Only explicitly selected getters are exposed.
d.getPressure();
// @ts-expect-error Native tools have one canonical .api.
d.specific;
