import { metaWearDevice } from "health-codec/local/metawear";
import { MetaWearLink, source } from "./fixtures/metawear.mjs";
export function createDevices() {
  const link = new MetaWearLink(),
    base = metaWearDevice(
      { accelerometer: true, temperature: 2, events: true },
      {
        profile: "metawear-1",
        source,
        expectedDeviceId: "selected",
        openLink: () => link,
        acquisition: {
          accelerometer: { rateHz: 100, rangeG: 4 },
          switch: true,
        },
      },
    );
  // Synthetic notifications on demand keep this hardware-free proof deterministic;no acquisition timer.
  return {
    motion: {
      device: {
        ...base,
        getAccelerometer(request, context) {
          link.emit([3, 4, 0, 0x20, 0, 0xc0, 0, 0]);
          return base.getAccelerometer(request, context);
        },
        getEvents(request, context) {
          link.emit([1, 1, 1]);
          return base.getEvents(request, context);
        },
      },
      setup: {},
    },
  };
}
