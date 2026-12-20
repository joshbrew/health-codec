import { openIsmrmrdFile } from "health-codec-node/ismrmrd";
const path = process.argv[2];
if (!path)
  throw Error(
    "Pass a host-authorized absolute established-protocol binary capture path.",
  );
const recording = await openIsmrmrdFile({ path });
try {
  const counts = Object.create(null);
  for await (const message of recording.messages) {
    counts[message.kind] = (counts[message.kind] ?? 0) + 1;
  }
  // Structural counts only: no samples,patient metadata,XML or filenames are logged.
  console.log({ counts, receivedBytes: recording.stats().receivedBytes });
} finally {
  await recording.close();
}
