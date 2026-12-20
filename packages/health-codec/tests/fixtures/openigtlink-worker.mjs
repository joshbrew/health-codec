import { parentPort, workerData, threadId } from "node:worker_threads";
import {
  decodeOpenIgtLink,
  openIgtPixelValues,
} from "../../dist/clinical/openigtlink.js";
const message = decodeOpenIgtLink(workerData);
if (message.kind !== "image") throw Error("Synthetic image expected");
const pixels = openIgtPixelValues(message);
parentPort.postMessage({ raw: message.raw, pixels, threadId }, [
  message.raw.buffer,
  pixels.buffer,
]);
