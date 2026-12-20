import { circularDevice } from "health-codec/local/circular";
import { circularFixture } from "../../health-codec/tests/circular-fixture.mjs";
export function createDevices() {
  return {
    ring: {
      setup: { metrics: ["hrvRmssd", "exercise", "skinTemperature"] },
      device: circularDevice({
        ...circularFixture().options,
        temperatureRecord: "skinTemperature",
      }),
    },
  };
}
