import {
  openIsmrmrdHdf5File,
  ismrmrdHdf5Device,
  ismrmrdHdf5Requirements,
} from "health-codec-node/ismrmrd/hdf5";
import { createHealthApi } from "health-codec/api";
const recording = await openIsmrmrdHdf5File({
  path: "C:/host/approved.mrd",
  pythonPath: "C:/host/python.exe",
  readTimeoutMs: 1000,
});
const header = (await recording.readAcquisition(0)).header;
const mask: bigint = header.channel_mask[0];
const images = recording.manifest.images;
const scan = createHealthApi({ scan: ismrmrdHdf5Device() }).device("scan");
await scan.setup({ path: "C:/host/approved.mrd", group: "/dataset" });
const result = await scan.getImaging({
  kind: "array",
  path: "/dataset/custom",
  index: 0,
});
if (result.status === "ok" && result.data.imaging.kind === "array") {
  const fileShape: readonly number[] = result.data.imaging.shape;
  void fileShape;
}
for await (const result of scan.stream("imaging", {
  kind: "waveform",
  start: 0,
  count: 2,
})) {
  void result;
}
scan.api.connection()?.stats();
const onlyHeader = await recording.readAcquisitionHeader(0);
const rawHeader: Uint8Array = onlyHeader.headerBytes;
const fixedFlags: bigint = onlyHeader.header.flags;
void [rawHeader, fixedFlags];
// @ts-expect-error A host-authorized path is required;there is no arbitrary remote file URL fallback.
scan.setup({ url: "https://example.invalid/record.mrd" });
// @ts-expect-error Family selection is explicit for mixed HDF5 datasets.
scan.getImaging({ index: 0 });
const optional: false = ismrmrdHdf5Requirements.implicitDownloads;
void [mask, images, optional];
