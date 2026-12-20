import { parentPort, workerData } from "node:worker_threads";
import { openTekscanMovie } from "health-codec/files/tekscan";
import { openOwnedBinaryFile } from "../../transports/files/binary-file.mjs";
const life = new AbortController();
let owned,
  parser,
  closing = false,
  busy = false;
async function cleanup() {
  if (closing) return;
  closing = true;
  life.abort();
  try {
    await parser?.close();
  } finally {
    await owned?.close();
  }
}
async function fail(e) {
  try {
    await cleanup();
  } finally {
    parentPort.postMessage({
      type: "failed",
      code: e?.code === "truncated" ? "format" : (e?.code ?? "transport"),
    });
    parentPort.close();
  }
}
parentPort.on("message", async (m) => {
  if (
    !m ||
    !Number.isSafeInteger(m.id) ||
    !["read", "close"].includes(m.method)
  )
    return;
  if (busy) {
    parentPort.postMessage({ type: "reply", id: m.id, code: "busy" });
    return;
  }
  busy = true;
  try {
    if (m.method === "close") {
      await cleanup();
      parentPort.postMessage({ type: "reply", id: m.id, value: true });
      parentPort.close();
      return;
    }
    if (closing) throw { code: "closed" };
    const r = await parser.read();
    parentPort.postMessage({
      type: "reply",
      id: m.id,
      value: r === null ? null : { frame: r.frame, done: r.done },
    });
  } catch (e) {
    await fail(e);
  } finally {
    busy = false;
  }
});
try {
  owned = await openOwnedBinaryFile(workerData.path, life.signal);
  parser = await openTekscanMovie(owned.input, {
    ...workerData.options,
    signal: life.signal,
  });
  parentPort.postMessage({ type: "ready", header: parser.metadata() });
} catch (e) {
  await fail(e);
}
