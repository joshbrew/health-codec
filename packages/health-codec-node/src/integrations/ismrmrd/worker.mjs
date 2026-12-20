import { parentPort, workerData as config } from "node:worker_threads";
import { openIsmrmrd, IsmrmrdError } from "health-codec/clinical/ismrmrd";
let source,
  recording,
  busy = false;
const code = (e) =>
  e instanceof IsmrmrdError
    ? e.code
    : ["aborted", "closed", "busy", "input"].includes(e?.code)
      ? e.code
      : e?.code === "deadline"
        ? "timeout"
        : "io";
try {
  if (config.kind === "file") {
    const { open } = await import("node:fs/promises"),
      file = await open(config.path, "r");
    let offset = 0;
    source = {
      async read(maxBytes) {
        const bytes = new Uint8Array(
          Math.min(maxBytes, Math.max(0, size - offset)),
        );
        if (!bytes.length) return null;
        let at = 0;
        while (at < bytes.length) {
          const { bytesRead } = await file.read(
            bytes,
            at,
            bytes.length - at,
            offset + at,
          );
          if (!bytesRead) throw new IsmrmrdError("io");
          at += bytesRead;
        }
        offset += bytes.length;
        return bytes;
      },
      async close() {
        await file.close();
      },
    };
    const stat = await file.stat(),
      size = stat.size;
    if (
      !stat.isFile() ||
      !Number.isSafeInteger(size) ||
      size > config.maxFileBytes
    )
      throw new IsmrmrdError("bounds");
  } else {
    const { openTcpPort } = await import("../../transports/network/tcp-port.mjs");
    const port = openTcpPort({
      host: config.host,
      port: config.port,
      timeoutMs: config.connectTimeoutMs,
      readTimeoutMs: null,
      maxPacketBytes: config.options.maxChunkBytes,
      maxBufferedBytes: config.maxBufferedBytes,
    });
    source = {
      async read(_max, signal) {
        try {
          return (await port.read({ signal })).bytes;
        } catch (e) {
          if (e?.code === "closed") return null;
          throw e;
        }
      },
      async close() {
        const result = await port.close();
        if (result.forced) throw new IsmrmrdError("io");
      },
    };
    await port.ready;
  }
  recording = openIsmrmrd(source, config.options);
  parentPort.postMessage({ type: "ready" });
  parentPort.on("message", async (m) => {
    if (busy) {
      parentPort.postMessage({
        type: "reply",
        id: m.id,
        code: "busy",
        stats: recording.stats(),
      });
      return;
    }
    busy = true;
    try {
      const result = await recording.messages.next();
      parentPort.postMessage(
        { type: "reply", id: m.id, result, stats: recording.stats() },
        result.value ? [result.value.raw.buffer] : [],
      );
    } catch (e) {
      parentPort.postMessage({
        type: "reply",
        id: m.id,
        code: code(e),
        stats: recording.stats(),
      });
    } finally {
      busy = false;
    }
  });
} catch (e) {
  await source?.close().catch(() => {});
  parentPort.postMessage({ type: "failed", code: code(e) });
  parentPort.close();
}
