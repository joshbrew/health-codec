import { nexusFileDevice } from "health-codec-node/nexus";
/** Replace EEG C3 with the exact label from your BioTrace EDF export. No path/owner is accepted from a remote setup body. */
export function createDevices(context) {
  return {
    board: {
      device: nexusFileDevice(
        { eeg: [{ signalIndex: 0, label: "EEG C3" }] },
        {
          path: process.env.NEXUS_EDF_PATH,
          source: context.source("board", "file"),
          events: true,
        },
      ),
      setup: {},
    },
  };
}
