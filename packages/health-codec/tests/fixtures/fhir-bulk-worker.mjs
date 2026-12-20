import { parentPort } from "node:worker_threads";
import { readFhirNdjson } from "../../dist/clinical/bulk.js";
parentPort.once("message", async (bytes) => {
  const source = (async function* () {
      yield bytes;
    })(),
    rows = [];
  for await (const row of readFhirNdjson(source)) rows.push(row);
  parentPort.postMessage(
    rows,
    rows.map((row) => row.rawBytes.buffer),
  );
});
