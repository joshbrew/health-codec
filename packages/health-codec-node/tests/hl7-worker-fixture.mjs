import { parentPort, workerData, threadId } from "node:worker_threads";
import { connectHl7V2 } from "../src/hl7-v2.mjs";
const link = await connectHl7V2({
  endpoint: { security: "plain", host: "127.0.0.1", port: workerData.port },
});
try {
  const { value } = await link.messages.next();
  parentPort.postMessage(
    {
      threadId,
      raw: value.message.raw,
      controlId: value.message.header.controlId,
    },
    [value.message.raw.buffer],
  );
} finally {
  await link.close();
}
