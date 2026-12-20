import { viatomPulsebitRecordingDevice } from "health-codec/local/viatom/pulsebit";
import {
  nativePulsebit,
  pulsebitNativeSource,
} from "../../../health-codec/tests/fixtures/viatom-pulsebit-native.mjs";
import {
  pulsebitOptions,
  pulsebitIndexRow,
} from "../../../health-codec/tests/fixtures/viatom-pulsebit.mjs";
export function createDevices() {
  return Object.fromEntries(
    [
      ["pulsebit", "Pulsebit"],
      ["hhm4", "HHM4"],
    ].map(([id, model]) => {
      const f = nativePulsebit({ model });
      return [
        id,
        {
          device: viatomPulsebitRecordingDevice(
            { ecg: true, heartRate: true, profile: true },
            {
              ...pulsebitOptions(model),
              ...pulsebitNativeSource(f),
              indexRow: pulsebitIndexRow(),
            },
          ),
          setup: {},
        },
      ];
    }),
  );
}
