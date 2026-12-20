import { bidsDevice, bidsBlobFile } from "health-codec/files/bids";
/** Trusted host inventory. Remote requests cannot select a path, transport, credentials or linked-dataset backend. */
export async function createDevices() {
  const json = (path, value) =>
    bidsBlobFile(path, new Blob([JSON.stringify(value)]));
  return {
    bids: {
      device: bidsDevice(),
      setup: [
        json("dataset_description.json", {
          Name: "Synthetic BIDS server",
          BIDSVersion: "1.11.2",
        }),
        json("task-rest_bold.json", {
          EchoTime: 0.03,
          Custom: { vendor: "unchanged" },
        }),
        json("sub-01/func/sub-01_task-rest_bold.json", { RepetitionTime: 2 }),
        bidsBlobFile("sub-01/func/sub-01_task-rest_bold.nii", new Blob([])),
      ],
    },
  };
}
