import {
  viatomLpBp2wDevice,
  viatomLpBp2wRecordingDevice,
  viatomLpBp2wIndexDevice,
} from "health-codec/local/viatom/lpbp2w";
import {
  lpPeer,
  indexBytes,
  recordingBytes,
  filePolicy,
  recordingPolicy,
} from "../../../health-codec/tests/fixtures/viatom-lpbp2w.mjs";
export function createDevices() {
  const p = lpPeer();
  return {
    live: {
      device: viatomLpBp2wDevice({ ecg: true, profile: true }, p.options),
      setup: {},
    },
    stored: {
      device: viatomLpBp2wRecordingDevice(
        { ecg: true, heartRate: true, profile: true },
        {
          ...recordingPolicy,
          source: p.options.source,
          bytes: recordingBytes(),
        },
      ),
      setup: {},
    },
    index: {
      device: viatomLpBp2wIndexDevice(
        { bloodPressure: true, profile: true },
        {
          ...filePolicy,
          kind: "blood-pressure",
          expectedUid: 123,
          source: p.options.source,
          bytes: indexBytes(),
        },
      ),
      setup: {},
    },
  };
}
