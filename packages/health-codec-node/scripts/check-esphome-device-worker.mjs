import { Worker } from "node:worker_threads";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { startEsphomePeer } from "../tests/esphome-test-peer.mjs";
import { selectedFixture } from "../tests/esphome-selected-fixture.mjs";
const p = await startEsphomePeer(selectedFixture());
let w;
try {
  w = new Worker(
    new URL("../tests/esphome-device-worker.mjs", import.meta.url),
    { workerData: p.options },
  );
  let timer;
  const result = await new Promise((r, j) => {
    timer = setTimeout(() => j(Error("worker deadline")), 10000);
    w.once("error", j);
    w.once("message", (m) => (m.error ? j(Error(m.error)) : r(m.result)));
  }).finally(() => clearTimeout(timer));
  assert.equal(result.commonReplayAndLiveCallback, true);
  const proof = {
    ...result,
    actualNodeWorker: true,
    independentNoisePeer: true,
  };
  if (process.argv[2])
    await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
  console.log(JSON.stringify(proof));
} finally {
  await w?.terminate();
  await p.close();
}
