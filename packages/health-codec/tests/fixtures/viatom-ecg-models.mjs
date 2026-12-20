import { ecgFixture, ecgGattFixture } from "./viatom-ecg.mjs";
import {
  monitorSessionFixture,
  monitorGattFixture,
} from "./viatom-monitor-session.mjs";
export const modelCases = [
  ["LEPU ER1", 184, "er1"],
  ["CMTouch", 165, "er2"],
  ["LEPU-ER2", 168, "er2"],
  ["EZY-HB-01", 229, "er2"],
  ["M12", 152, "er3"],
  ["M5", 176, "er3"],
  ["ER1", 7, "er1"],
  ["VBeat", 16, "er1"],
  ["HHM1", 73, "er1"],
  ["ER1S", 127, "er1"],
  ["ER1-S", 145, "er1"],
  ["ER1-H", 146, "er1"],
  ["ER1-W", 147, "er1"],
  ["ER1-L", 148, "er1"],
  ["ER2", 33, "er2"],
  ["DuoEK", 8, "er2"],
  ["HHM2", 74, "er2"],
  ["HHM3", 75, "er2"],
  ["LP ER2", 77, "er2"],
  ["ER2-S", 149, "er2"],
  ["ER3", 95, "er3"],
  ["Lepod", 96, "lepod"],
  ["Lepod Pro", 151, "lepod"],
];
export function ecgModelPeer(model = "DuoEK", extra = {}, gatt) {
  const family = modelCases.find((r) => r[0] === model)?.[2];
  if (!family) throw Error("Unknown fixture model");
  const monitor = family === "er3" || family === "lepod";
  const f = gatt
    ? (monitor ? monitorGattFixture : ecgGattFixture)(family, gatt, extra)
    : (monitor ? monitorSessionFixture : ecgFixture)(family, extra);
  const { family: _family, ...options } = f.options;
  return {
    ...f,
    options: {
      ...options,
      profile: "ecg-models-sdk139-readonly",
      model,
      expectedSerial: "SYNTHETIC",
      expectedBranch: "SYNTH001",
      expectedFirmware: [1, 0, 5, 0],
    },
  };
}
