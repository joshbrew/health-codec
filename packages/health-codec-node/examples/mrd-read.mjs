import { resolve } from "node:path";
import { openMrdFile } from "health-codec-node/mrd";
const [path, format = "binary", protocol = "Mrd"] = process.argv.slice(2);
if (!path)
  throw Error(
    "Usage: node mrd-read.mjs FILE binary|ndjson [Mrd|MrdNoiseCovariance]",
  );
const recording = await openMrdFile({ path: resolve(path), format, protocol });
try {
  for await (const row of recording.messages)
    console.log(
      JSON.stringify({
        kind: row.kind,
        ...(row.kind === "data"
          ? { index: String(row.index), tag: row.data.kind }
          : {}),
        serializedBytes: row.raw.length,
      }),
    );
} finally {
  await recording.close();
}
