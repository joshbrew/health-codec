import {
  openNifti,
  niftiValues,
  niftiDevice,
  niftiAffine,
} from "health-codec/files/nifti";
import type { NiftiSource, NiftiHeader } from "health-codec/files/nifti";
import { createHealthApi } from "health-codec/api";
declare const source: NiftiSource;
const recording = await openNifti(source),
  header: NiftiHeader = recording.manifest.header;
const count: bigint = header.voxelCount;
const block = await recording.readVoxels({ start: 0n, count: 64 }),
  decoded = niftiValues(block);
if (decoded.type === "int64") {
  const exact: BigInt64Array = decoded.values;
  void exact;
}
if (decoded.type === "complex64") {
  const realImag: Float32Array = decoded.values;
  void realImag;
}
const scan = createHealthApi({
  scan: niftiDevice({
    open: async (input: { source: NiftiSource }) => openNifti(input.source),
  }),
}).device("scan");
await scan.setup({ source });
const result = await scan.getImaging({ count: 4 });
if (result.status === "ok") {
  const bytes: Uint8Array = result.data.imaging.raw;
  const index: bigint = result.data.imaging.start;
  void [bytes, index];
}
scan.api.connection()?.readVoxels({ count: 1 });
niftiAffine(header, "qform");
// @ts-expect-error Exact NIfTI-2 indexing requires bigint, no lossy coercion.
recording.readVoxels({ start: 1, count: 4 });
// @ts-expect-error Host source input retained by the concrete factory.
scan.setup({});
// @ts-expect-error Canonical native tools only.
scan.specific;
void count;
