import { viatomSiDevice } from "health-codec/local/viatom/oxy-si";
import { siPeer } from "../../../health-codec/tests/fixtures/viatom-oxy-si.mjs";
import { allS3Streams } from "../../../health-codec/tests/fixtures/viatom-oxy-s3.mjs";
export function createDevices() {
  const p = siPeer({
    model: "Si PO2",
    respond: ({ command }) => {
      if (command === 16) for (const cmd of [17, 17, 18, 19, 20]) p.emit(cmd);
    },
  });
  return {
    si: {
      device: viatomSiDevice(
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
