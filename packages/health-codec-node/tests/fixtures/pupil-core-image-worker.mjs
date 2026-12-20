import { parentPort } from "node:worker_threads";
import { startPupilCoreImageWorker } from "health-codec/local/pupil-core";
startPupilCoreImageWorker({
  postMessage: (message, transfer = []) =>
    parentPort.postMessage(message, transfer),
  onMessage: (listener) => parentPort.on("message", listener),
});
