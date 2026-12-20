import { samsungHealthDevice } from "health-codec/local/samsung";
import { samsungFixture } from "../../health-codec/tests/samsung-history-fixture.mjs";
export function createDevices() {
  return {
    phone: {
      setup: { metrics: ["basalMetabolicRate", "bloodPressure", "exercise"] },
      device: samsungHealthDevice(samsungFixture().options),
    },
  };
}
