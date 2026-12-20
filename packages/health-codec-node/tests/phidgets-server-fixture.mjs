import { phidgetDevice } from "health-codec/local/phidgets";
import { phidgetFixture } from "./fixtures/phidgets.mjs";
export function createDevices() {
  const f = phidgetFixture(),
    base = phidgetDevice(
      "VoltageRatioInput",
      {
        force: {
          from: "voltageRatio",
          unit: "N",
          calibration: { zero: 0.001, scale: 1000 },
        },
        profile: true,
        activity: true,
      },
      f.options,
    );
  return {
    bridge: {
      device: {
        ...base,
        getForce(request, context) {
          f.channel().onVoltageRatioChange(0.003);
          f.channel().onVoltageRatioChange(NaN);
          return base.getForce(request, context);
        },
        getActivity(request, context) {
          f.channel().onVoltageRatioChange(0.004);
          return base.getActivity(request, context);
        },
      },
      setup: {},
    },
  };
}
