import {
  viatomBp3Device,
  viatomBp3IndexDevice,
  viatomBp3RecordingDevice,
} from "health-codec/local/viatom/bp3";
import {
  bp3Peer,
  bp3Index,
  bp3StoredPolicy,
  bp3Context,
  bp3EcgFile,
  bp3PressureFile,
} from "../../../health-codec/tests/fixtures/viatom-bp3.mjs";
export function createDevices() {
  const live = bp3Peer(),
    history = bp3Peer({ files: { "bp.list": bp3Index() } }),
    { source, ...native } = history.options;
  return {
    live: {
      device: viatomBp3Device(
        { ecg: true, pressure: true, heartRate: true, profile: true },
        live.options,
      ),
      setup: {},
    },
    history: {
      device: viatomBp3IndexDevice(
        { bloodPressure: true, profile: true },
        {
          ...bp3StoredPolicy,
          kind: "blood-pressure",
          expectedUid: 123,
          source,
          native,
        },
      ),
      setup: {},
    },
    ecg: {
      device: viatomBp3RecordingDevice(
        { ecg: true, profile: true },
        {
          ...bp3StoredPolicy,
          kind: "ecg",
          context: bp3Context,
          source,
          bytes: bp3EcgFile(),
        },
      ),
      setup: {},
    },
    pressure: {
      device: viatomBp3RecordingDevice(
        { pressure: true, profile: true },
        {
          ...bp3StoredPolicy,
          expectedVersion: 3,
          expectedType: 3,
          kind: "pressure",
          context: bp3Context,
          source,
          bytes: bp3PressureFile(),
        },
      ),
      setup: {},
    },
  };
}
