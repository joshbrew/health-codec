import { viatomS3Device } from "health-codec/local/viatom/oxy-s3";
import {
  s3Peer,
  allS3Streams,
} from "../../../health-codec/tests/fixtures/viatom-oxy-s3.mjs";
export function createDevices() {
  const p = s3Peer({
    respond: ({ command }) => {
      if (command === 16) for (const cmd of [17, 18, 19, 20]) p.emit(cmd);
    },
  });
  return {
    s3: {
      device: viatomS3Device(
        {
          heartRate: true,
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
