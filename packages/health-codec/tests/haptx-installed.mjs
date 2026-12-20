import { Worker, isMainThread, parentPort } from "node:worker_threads";
import { runProof } from "./flow.mjs";
import { runDeviceProof } from "./device-flow.mjs";
async function run() {
  return {
    ...(await runProof({
      entry: "health-codec/local/haptx",
      fixture: "./fixture.mjs",
    })),
    ...(await runDeviceProof({
      entry: "health-codec/local/haptx",
      apiEntry: "health-codec/api",
      fixture: "./fixtures/haptx-device.mjs",
    })),
  };
}
if (isMainThread) {
  const direct = await run(),
    worker = new Worker(new URL(import.meta.url));
  const threaded = await new Promise((resolve, reject) => {
    worker.once("message", resolve);
    worker.once("error", reject);
    worker.once("exit", (n) => {
      if (n) reject(Error("Worker failed"));
    });
  });
  await worker.terminate();
  console.log(
    JSON.stringify({
      ...direct,
      moduleWorker:
        threaded.recordShapes === 14 && threaded.commonPassiveDevice,
    }),
  );
} else parentPort.postMessage(await run());
