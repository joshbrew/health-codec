import {
  viatomBp2wDevice,
  viatomBp2wRecordingDevice,
} from "health-codec/local/viatom/bp2w";
import { bp2Native } from "../../../health-codec/tests/fixtures/viatom-bp2-native.mjs";
import { bp2Stored } from "../../../health-codec/tests/fixtures/viatom-bp2-recordings.mjs";
export function createDevices() {
  const p = bp2Native(),
    options = { ...p.options, profile: "bp2w-sdk139-rt" };
  return {
    live: {
      device: viatomBp2wDevice({ ecg: true, profile: true }, options),
      setup: {},
    },
    stored: {
      device: viatomBp2wRecordingDevice(
        { ecg: true, heartRate: true },
        {
          source: p.options.source,
          bytes: bp2Stored(),
          profile: "bp2w-sdk139-stored",
          kind: "ecg",
          expectedVersion: 1,
          checksum: "preserve",
        },
      ),
      setup: {},
    },
  };
}
