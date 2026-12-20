import { viatomOxy2AutomaticDevice } from "health-codec/local/viatom/oxy2-models";
import { oxy2AutomaticPeer } from "../../../health-codec/tests/fixtures/viatom-oxy2-automatic.mjs";
import { allS3Streams } from "../../../health-codec/tests/fixtures/viatom-oxy-s3.mjs";
export function createDevices() {
  const p = oxy2AutomaticPeer({
    model: "SHQO2Pro",
    respond: ({ command }) => {
      if (command === 16)
        queueMicrotask(() => {
          for (const feed of [17, 17, 19, 20]) p.emit(feed);
        });
    },
  });
  return {
    ring: {
      device: viatomOxy2AutomaticDevice(
        {
          heartRate: true,
          sleep: true,
          ppg: "raw-optical",
          accelerometer: true,
          profile: true,
        },
        { ...p.options, streams: allS3Streams() },
      ),
      setup: {},
    },
  };
}
