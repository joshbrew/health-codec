import { Worker, isMainThread, parentPort } from "node:worker_threads";
import { runProof } from "./flow.mjs";
import { runServerProof } from "./server-flow.mjs";
if (isMainThread) {
  const direct = await runProof(process.argv[2]),
    worker = new Worker(new URL(import.meta.url), { argv: [process.argv[2]] });
  const threaded = await new Promise((resolve, reject) => {
    worker.once("message", resolve);
    worker.once("error", reject);
    worker.once("exit", (n) => {
      if (n) reject(Error("Worker failed"));
    });
  });
  await worker.terminate();
  const server = await runServerProof(process.argv[2]);
  console.log(
    JSON.stringify({
      ...direct,
      ...server,
      moduleWorker: threaded.actualNativeGateway,
    }),
  );
} else parentPort.postMessage(await runProof(process.argv[2]));
