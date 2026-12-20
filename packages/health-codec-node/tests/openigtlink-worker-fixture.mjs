import { parentPort, workerData, threadId } from "node:worker_threads";
import { connectOpenIgtLink } from "../src/openigtlink.mjs";
import { openIgtPixelValues } from "health-codec/clinical/openigtlink";
const link = await connectOpenIgtLink({
  host: "127.0.0.1",
  port: workerData.port,
});
try {
  const { value } = await link.messages.next(),
    message = value.message;
  if (message.kind !== "image") throw Error("Synthetic image expected");
  const pixels = openIgtPixelValues(message);
  parentPort.postMessage({ threadId, raw: message.raw, pixels }, [
    message.raw.buffer,
    pixels.buffer,
  ]);
} finally {
  await link.close();
}
