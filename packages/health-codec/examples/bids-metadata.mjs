/** Offline synthetic example: no credentials, image decoder, backend or network. */
import { openBidsDataset, bidsBlobFile } from "health-codec/files/bids";
const json = (path, data) =>
  bidsBlobFile(path, new Blob([JSON.stringify(data)]));
const path = "sub-01/func/sub-01_task-rest_bold.nii";
const dataset = await openBidsDataset([
  json("dataset_description.json", {
    Name: "Synthetic study",
    BIDSVersion: "1.11.2",
  }),
  json("task-rest_bold.json", { EchoTime: 0.03, RepetitionTime: 1 }),
  json("sub-01/func/sub-01_task-rest_bold.json", { RepetitionTime: 2 }),
  bidsBlobFile(path, new Blob([])),
]);
try {
  const scan = await dataset.metadata(path);
  console.log({
    echoTime: scan.data.EchoTime,
    repetitionTime: scan.data.RepetitionTime,
    source: scan.origins.RepetitionTime,
  });
} finally {
  await dataset.close();
}
