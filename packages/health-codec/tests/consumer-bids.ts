import {
  openBidsDataset,
  bidsBlobFile,
  bidsDevice,
  bidsBrowserFiles,
} from "health-codec/files/bids";
import type {
  BidsFile,
  BidsDatasetDescription,
  BidsMetadata,
  BidsReference,
} from "health-codec/files/bids";
import { createHealthApi } from "health-codec/api";
import type { RemoteHealthApi } from "health-codec/api/remote";
import { openNifti } from "health-codec/files/nifti";
declare const files: readonly BidsFile[];
declare const browserFiles: FileList;
bidsBrowserFiles(Array.from(browserFiles), "selected-dataset");
const ds = await openBidsDataset(files);
const description: BidsDatasetDescription = ds.description.data;
const container: string | undefined =
  description.GeneratedBy?.[0].Container?.Type;
const result = await ds.metadata("sub-01/func/sub-01_task-rest_bold.nii");
const echo: number | readonly number[] | undefined = result.data.EchoTime;
const source: string = result.origins.EchoTime.path;
const custom = result.data.CustomVendorMetadata;
const ref: BidsReference = ds.reference(
  "bids::sub-01/func/sub-01_task-rest_bold.nii",
);
if (ref.kind === "linked") {
  const base: string = ref.base;
  void base;
}
const codec = createHealthApi({ dataset: bidsDevice() }).device("dataset");
await codec.setup(files);
const reading = await codec.getImaging({ path: result.path });
if (reading.status === "ok") {
  const metadata: BidsMetadata = reading.data.imaging.data;
  void metadata;
}
codec.api.connection()?.reference("bids:raw:sub-01/anat/sub-01_T1w.nii.gz");
const recording = await openNifti({
  ...ds.file(result.path),
  async close() {},
});
await recording.close();
await codec.disconnect();
declare const remote: RemoteHealthApi<{ study: ReturnType<typeof bidsDevice> }>;
const remoteReading = await remote.devices.study.getImaging({
  path: result.path,
});
if (remoteReading.status === "ok") {
  const native: BidsMetadata = remoteReading.data.imaging.data;
  const exactJson: Uint8Array = remoteReading.data.imaging.sidecars[0].raw;
  void [native, exactJson];
}
void [container, echo, source, custom, bidsBlobFile, description];
// @ts-expect-error Echo time is numerical; runtime shape checks agree.
const invalid: BidsMetadata = { EchoTime: "two" };
// @ts-expect-error Native tools have one canonical property.
codec.specific;
// @ts-expect-error A filename must be supplied explicitly.
codec.getImaging({});
void invalid;
