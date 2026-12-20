import { labChartDevice } from "health-codec-node/powerlab";
import { fixtureArgs, source } from "./labchart-test-runtime.mjs";
export function createDevices() {
  const pythonExecutable = new URL(import.meta.url).searchParams.get(
    "pythonExecutable",
  );
  return {
    board: {
      device: labChartDevice(
        {
          ppg: [{ channelNumber: 1, label: "finger", unit: "source-unit" }],
          emg: [{ channelNumber: 2 }],
        },
        {
          pythonExecutable,
          pythonArgs: fixtureArgs(),
          documentFullName: "C:\\fixture\\capture.adicht",
          source: source(),
          recordNumber: 1,
          ticksPerRead: 4,
          events: true,
        },
      ),
      setup: {},
    },
  };
}
