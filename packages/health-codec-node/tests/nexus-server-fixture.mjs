import { nexusFileDevice } from "health-codec-node/nexus";
export function createDevices(context) {
  const path = new URL(import.meta.url).searchParams.get("file");
  return {
    board: {
      device: nexusFileDevice(
        { eeg: [{ signalIndex: 0, label: "EEG C3" }] },
        { path, source: context.source("board", "file"), events: true },
      ),
      setup: {},
    },
  };
}
