import { parentPort } from "node:worker_threads";
import {
  readDicomMultipart,
  parseDicomJson,
  dicomValueRepresentations,
} from "../../dist/clinical/dicomweb.js";
parentPort.once("message", async ({ wire, contentType, metadata }) => {
  const source = (async function* () {
      yield wire;
    })(),
    parts = [];
  for await (const part of readDicomMultipart(source, contentType))
    parts.push(part);
  parentPort.postMessage(
    {
      parts,
      metadata: parseDicomJson(metadata),
      vrCount: dicomValueRepresentations.length,
    },
    parts.map((p) => p.body.buffer),
  );
});
