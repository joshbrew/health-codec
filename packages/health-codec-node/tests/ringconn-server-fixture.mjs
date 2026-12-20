import { ringConnDevice } from "health-codec/local/ringconn";
import { ringConnFixture } from "../../health-codec/tests/ringconn-fixture.mjs";
export function createDevices() {
  return {
    ring: {
      setup: { metrics: ["skinTemperature", "sleep"] },
      device: ringConnDevice(ringConnFixture().options),
    },
  };
}
