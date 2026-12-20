import { openNiftiFile, niftiDevice } from "health-codec-node/nifti";
import { createHealthApi } from "health-codec/api";
const record = await openNiftiFile({
  path: "C:/host/approved.nii.gz",
  compression: "gzip",
});
const shape: readonly bigint[] = record.manifest.header.shape;
const scan = createHealthApi({ scan: niftiDevice() }).device("scan");
await scan.setup({ path: "C:/host/scan.nii" });
const block = await scan.getImaging({ start: 4n, count: 128 });
if (block.status === "ok") {
  const data: Uint8Array = block.data.imaging.raw;
  void data;
}
for await (const b of scan.stream("imaging", { start: 0n, count: 32n })) {
  if (b.status === "ok") {
    const c: number = b.data.imaging.count;
    void c;
  }
}
scan.api.connection()?.readVoxels({ count: 1 });
// @ts-expect-error .nii header path is mandatory; no implicit remote path.
scan.setup({ imagePath: "C:/host/image.img" });
// @ts-expect-error Native gzip selection is explicit; no archive reader.
openNiftiFile({ path: "C:/host/scan.zip", compression: "zip" });
void shape;
