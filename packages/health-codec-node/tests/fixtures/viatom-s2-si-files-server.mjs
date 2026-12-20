import {
  viatomS2RecordingDevice,
  viatomS2SleepRecordingDevice,
} from "health-codec/local/viatom/oxy-s2";
import { viatomSiRecordingDevice } from "health-codec/local/viatom/oxy-si";
import {
  s2FilePeer,
  siFilePeer,
  s2ClassicPolicy,
  s2SleepPolicy,
  siClassicPolicy,
} from "../../../health-codec/tests/fixtures/viatom-s2-si-files.mjs";
import { nativeName } from "../../../health-codec/tests/fixtures/viatom-files.mjs";
export function createDevices() {
  const devices = {};
  for (const layout of ["header80", "trailer88"]) {
    const p = s2FilePeer("oxy2", layout),
      { source, ...native } = p.options;
    devices[layout] = {
      device: viatomS2SleepRecordingDevice(
        { sleep: true, profile: true },
        {
          ...s2SleepPolicy(layout),
          source,
          native: { ...native, fileName: nativeName },
        },
      ),
      setup: {},
    };
  }
  for (const model of ["BBSM S2", "Si PO6", "Si PO2", "Si PO4"]) {
    const p = model === "BBSM S2" ? s2FilePeer("oxy") : siFilePeer(model),
      { source, ...native } = p.options,
      options = {
        ...(model === "BBSM S2" ? s2ClassicPolicy : siClassicPolicy(model)),
        source,
        native: { ...native, fileName: nativeName },
      };
    devices[
      model === "BBSM S2" ? "s2" : model.toLowerCase().replaceAll(" ", "-")
    ] = {
      device:
        model === "BBSM S2"
          ? viatomS2RecordingDevice({ heartRate: true, profile: true }, options)
          : viatomSiRecordingDevice(
              { heartRate: true, profile: true },
              options,
            ),
      setup: {},
    };
  }
  return devices;
}
