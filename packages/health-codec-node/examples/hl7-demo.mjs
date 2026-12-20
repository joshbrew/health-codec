/** Finite synthetic loopback round trip. No hospital/device listener or durable storage is configured. */
import { Worker, isMainThread, parentPort } from "node:worker_threads";
import { createServer } from "node:net";
import { connectHl7V2, adoptHl7V2Socket } from "../src/hl7-v2.mjs";
import {
  parseHl7V2,
  buildHl7Ack,
  matchHl7Ack,
} from "health-codec/clinical/hl7-v2";
const synthetic = new TextEncoder().encode(
  "MSH|^~\\&|DEMO-SENDER|DEMO|DEMO-RECEIVER|DEMO|20261023120000-0700||ORU^R01^ORU_R01|demo-001|T|2.5.1||||||ASCII\rOBX|1|NM|DEMO||071.00\r",
);
if (isMainThread) {
  const worker = new Worker(new URL(import.meta.url));
  const exited = new Promise((resolve) => worker.once("exit", resolve));
  let link;
  try {
    const port = await new Promise((resolve, reject) => {
      worker.once("message", (m) =>
        m.port ? resolve(m.port) : reject(Error("Synthetic host failed")),
      );
      worker.once("error", reject);
      worker.once("exit", () =>
        reject(Error("Synthetic host exited before readiness")),
      );
    });
    link = await connectHl7V2({
      endpoint: { security: "plain", host: "127.0.0.1", port },
    });
    const original = parseHl7V2(synthetic);
    await link.send(original.raw);
    const received = await link.messages.next(),
      ack = matchHl7Ack(original, received.value.message);
    console.log(
      JSON.stringify({
        synthetic: true,
        workerHosted: true,
        ack: ack.code,
        applicationAccepted: ack.successful,
        backendDownloads: 0,
      }),
    );
  } finally {
    await link?.close();
    worker.postMessage("stop");
    const timer = setTimeout(() => void worker.terminate(), 2000);
    await exited;
    clearTimeout(timer);
  }
} else {
  const links = new Set(),
    server = createServer((socket) => {
      const link = adoptHl7V2Socket(socket, { security: "plain" });
      links.add(link);
      void (async () => {
        try {
          for await (const { message } of link.messages) {
            // This demonstration accepts only its exact synthetic fixture. Parsing is not the application decision.
            if (message.text !== new TextDecoder().decode(synthetic))
              throw Error("Unexpected synthetic message");
            const response = buildHl7Ack(message, {
              decision: { code: "AA", responsibility: "application-accepted" },
              controlId: "demo-reply-001",
              timestamp: "20261023120001-0700",
            });
            await link.send(response.raw);
          }
        } finally {
          links.delete(link);
          await link.close();
        }
      })().catch(() => {});
    });
  server.maxConnections = 1;
  server.listen(0, "127.0.0.1", () =>
    parentPort.postMessage({ port: server.address().port }),
  );
  server.on("error", () => {
    parentPort.postMessage({ failed: true });
    parentPort.close();
  });
  parentPort.on("message", async (message) => {
    if (message === "stop") {
      await Promise.all([...links].map((link) => link.close()));
      await new Promise((resolve) => server.close(resolve));
      parentPort.close();
    }
  });
}
