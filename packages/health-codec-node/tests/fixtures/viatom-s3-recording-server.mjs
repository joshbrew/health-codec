import { viatomS3RecordingDevice } from "health-codec/local/viatom/oxy-s3";
import {
  s3StoredPolicy,
  s3FilePeer,
} from "../../../health-codec/tests/fixtures/viatom-s3-recording.mjs";
import { nativeName } from "../../../health-codec/tests/fixtures/viatom-files.mjs";
export function createDevices() {
  return Object.fromEntries(
    ["header80", "trailer88"].map((layout) => {
      const p = s3FilePeer(layout === "header80" ? "oxy" : "oxy2", layout),
        { source, ...native } = p.options;
      return [
        layout,
        {
          device: viatomS3RecordingDevice(
            { sleep: true, heartRate: true, profile: true },
            {
              ...s3StoredPolicy(layout),
              source,
              native: { ...native, fileName: nativeName },
              batchSamples: 2,
            },
          ),
          setup: {},
        },
      ];
    }),
  );
}
