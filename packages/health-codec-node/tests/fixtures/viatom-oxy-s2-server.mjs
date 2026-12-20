import { viatomS2Device } from "health-codec/local/viatom/oxy-s2";
import { s2Peer } from "../../../health-codec/tests/fixtures/viatom-oxy-s2.mjs";
import { allS3Streams } from "../../../health-codec/tests/fixtures/viatom-oxy-s3.mjs";
export function createDevices() {
  const p = s2Peer({
    respond: ({ command }) => {
      if (command === 16) for (const cmd of [17, 17, 18, 19, 20]) p.emit(cmd);
    },
  });
  return {
    s2: {
      device: viatomS2Device(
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
