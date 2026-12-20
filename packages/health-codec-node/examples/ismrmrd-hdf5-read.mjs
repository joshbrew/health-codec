import { openIsmrmrdHdf5File } from "health-codec-node/ismrmrd/hdf5";
const path = process.argv[2];
if (!path)
  throw Error(
    "Pass an authorized absolute established ISMRMRD HDF5 container path.",
  );
const file = await openIsmrmrdHdf5File({
  path,
  ...(process.argv[3] ? { group: process.argv[3] } : {}),
});
try {
  const m = file.manifest;
  // Structural counts only;no filename,XML,patient fields or sample values are logged.
  console.log({
    acquisitions: m.acquisitions?.count ?? 0,
    waveforms: m.waveforms?.count ?? 0,
    imageSeries: m.images.length,
    arrays: m.arrays.length,
  });
  if (m.acquisitions?.count) {
    const first = await file.readAcquisition(0);
    console.log({
      kind: first.kind,
      channels: first.header.active_channels,
      samples: first.header.number_of_samples,
      dataBytes: first.data.length,
    });
  }
  console.log(await file.stats());
} finally {
  await file.close();
}
