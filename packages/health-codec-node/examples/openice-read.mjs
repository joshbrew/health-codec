/** Explicit real backend/network selection;no downloads or SDK/model discovery. Prints structure only. */
import { connectOpenIce } from "health-codec-node/openice";
const [
  pythonPath,
  domain,
  partition,
  uniqueDeviceIdentifier,
  wireProfile = "idl",
] = process.argv.slice(2);
if (
  !pythonPath ||
  !domain ||
  partition === undefined ||
  !uniqueDeviceIdentifier
)
  throw Error(
    "Usage:openice-read ABSOLUTE_PYTHON DOMAIN LITERAL_PARTITION SELECTED_UDI [idl|published-xml]",
  );
const connection = await connectOpenIce({
  pythonPath,
  domainId: Number(domain),
  partitions: [partition],
  uniqueDeviceIdentifier,
  wireProfile,
  readers: {
    numeric: { topic: "Numeric" },
    waveform: { topic: "SampleArray" },
    identity: { topic: "DeviceIdentity" },
  },
});
try {
  for (const name of ["numeric", "waveform", "identity"]) {
    const batch = await connection.take(name, { waitMs: 1000 });
    console.log({
      reader: batch.reader,
      topic: batch.topic,
      samples: batch.samples.length,
      valid: batch.samples.filter((s) => s.info.valid_data).length,
    });
  }
} finally {
  await connection.close();
}
