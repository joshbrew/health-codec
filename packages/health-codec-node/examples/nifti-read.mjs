import { openNiftiFile } from "health-codec-node/nifti";
import { niftiValues } from "health-codec/files/nifti";
const path = process.argv[2];
if (!path)
  throw Error(
    "Pass an authorized absolute .nii path, optionally followed by --gzip.",
  );
const recording = await openNiftiFile({
  path,
  compression: process.argv.includes("--gzip") ? "gzip" : "none",
});
try {
  const h = recording.manifest.header,
    count = Number(h.voxelCount < 1024n ? h.voxelCount : 1024n),
    block = await recording.readVoxels({ count });
  // Summarize structural metadata only; no patient/free-text metadata or sample values are logged.
  console.log({
    version: h.version,
    shape: h.shape.map(String),
    datatype: h.datatype.name,
    storedBytes: block.raw.length,
  });
  if (h.datatype.componentBytes < 16) {
    const typed = niftiValues(block);
    console.log({
      type: typed.type,
      components: typed.components,
      elements: typed.values.length,
    });
  }
} finally {
  await recording.close();
}
