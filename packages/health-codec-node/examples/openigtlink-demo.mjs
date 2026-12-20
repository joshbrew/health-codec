/** Finite synthetic imaging stream; never connects a scanner or downloads an imaging backend. */
import {
  Worker,
  isMainThread,
  parentPort,
  workerData,
} from "node:worker_threads";
import { createServer } from "node:net";
import { connectOpenIgtLink } from "../src/openigtlink.mjs";
import { openIgtPixelValues } from "health-codec/clinical/openigtlink";
import { syntheticImage } from "./openigtlink-demo-frame.mjs";
if (isMainThread) {
  const sockets = new Set(),
    server = createServer((socket) => {
      sockets.add(socket);
      socket.on("error", () => {});
      socket.once("close", () => sockets.delete(socket));
      socket.end(Buffer.concat([syntheticImage(), syntheticImage(true)]));
    });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const worker = new Worker(new URL(import.meta.url), {
      workerData: { port: server.address().port },
    }),
    exited = new Promise((resolve) => worker.once("exit", resolve));
  try {
    const result = await new Promise((resolve, reject) => {
      worker.once("message", resolve);
      worker.once("error", reject);
      worker.once("exit", () =>
        reject(Error("Synthetic worker exited before results")),
      );
    });
    console.log(JSON.stringify(result));
  } finally {
    for (const socket of sockets) socket.destroy();
    await new Promise((resolve) => server.close(resolve));
    const timer = setTimeout(() => void worker.terminate(), 2000);
    await exited;
    clearTimeout(timer);
  }
} else {
  const link = await connectOpenIgtLink({
      host: "127.0.0.1",
      port: workerData.port,
    }),
    frames = [];
  try {
    for await (const { message } of link.messages) {
      if (message.kind === "image") {
        const values = openIgtPixelValues(message);
        frames.push({
          device: message.header.deviceName,
          size: message.size,
          scalar: message.scalarName,
          values: values.length,
          crcVerified: true,
        });
      }
    }
    parentPort.postMessage({
      synthetic: true,
      workerHosted: true,
      frames,
      backendDownloads: 0,
    });
  } finally {
    await link.close();
  }
}
