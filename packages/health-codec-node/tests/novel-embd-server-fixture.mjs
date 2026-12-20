import { createDevices as recipe } from "../examples/loadsol-embd-devices.mjs";
import { phidgetFixture } from "../../health-codec/tests/fixtures/phidgets.mjs";
export function createDevices(context) {
  const f = phidgetFixture("VoltageInput"),
    devices = recipe(context, {
      ...f.options,
      dataIntervalMs: 8,
      calibration: { zero: 0, scale: 2000 },
    }),
    definition = devices.embd.device;
  // Test producer only. Production recipe neither synthesizes data nor loads this fixture.
  devices.embd.device = {
    ...definition,
    setup: async (...args) => {
      const ready = await definition.setup(...args);
      for (const v of [1.25, -0, 2.6, NaN]) f.channel().onVoltageChange(v);
      return ready;
    },
  };
  return devices;
}
