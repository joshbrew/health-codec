import { Worker } from "node:worker_threads";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { startEsphomePeer } from "../tests/esphome-test-peer.mjs";
const p = await startEsphomePeer();
let worker;
try {
  worker = new Worker(
    new URL("../tests/esphome-transport-worker.mjs", import.meta.url),
    { workerData: p.options },
  );
  let timer;
  const result = await new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(Error("ESPHome worker deadline")), 10000);
    worker.on("error", reject);
    worker.once("message", (m) =>
      m.error ? reject(Error(m.error)) : resolve(m.result),
    );
  }).finally(() => clearTimeout(timer));
  assert.equal(result.independentNoisePeer, true);
  assert.equal(result.cleanClose, true);
  const proof = {
    ...result,
    actualNodeWorker: true,
    computeOwner: "worker",
    testProtocolPeerOnly: true,
  };
  if (process.argv[2])
    await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
  console.log(JSON.stringify(proof));
} finally {
  await worker?.terminate();
  await p.close();
}
