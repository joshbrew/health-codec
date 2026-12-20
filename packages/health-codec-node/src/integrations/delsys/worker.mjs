import { parentPort, workerData } from "node:worker_threads";
import { createTrignoConnection, trignoPorts } from "health-codec/local/trigno";
import { openTcpPort } from "../../transports/network/tcp-port.mjs";
const { options } = workerData,
  host = options.host ?? "127.0.0.1";
let connection;
const errorCode = (e) =>
  [
    "input",
    "bounds",
    "protocol",
    "closed",
    "busy",
    "deadline",
    "aborted",
    "ownership",
    "native-rejected",
    "transport",
    "stopped",
  ].includes(e?.code)
    ? e.code
    : "transport";
try {
  const tcp = {
    host,
    timeoutMs: options.timeoutMs ?? 30000,
    readTimeoutMs: null,
    maxBufferedBytes: options.maxBufferedBytes ?? 1048576,
  };
  connection = createTrignoConnection({
    ...options,
    connectControl: (signal) =>
      openTcpPort({ ...tcp, port: options.commandPort ?? 50040, signal }),
    connectData: (_port, signal) =>
      openTcpPort({
        ...tcp,
        port: options.dataPorts?.[_port] ?? trignoPorts[_port].port,
        signal,
        maxPacketBytes: Math.min(
          65536,
          (options.maxRows ?? 1024) *
            (options.maxPendingBlocks ?? 64) *
            trignoPorts[_port].channels *
            4,
        ),
      }),
  });
  connection.ready.then(
    (descriptor) => parentPort.postMessage({ type: "ready", descriptor }),
    async (e) =>
      parentPort.postMessage({
        type: "failed",
        code: errorCode(e),
        reply: e?.reply,
        closeReport: await connection.close(),
      }),
  );
} catch (e) {
  parentPort.postMessage({ type: "failed", code: errorCode(e) });
  parentPort.close();
}
parentPort.on("message", async (m) => {
  if (
    !connection ||
    !m ||
    !Number.isSafeInteger(m.id) ||
    ![
      "query",
      "querySensor",
      "queryChannel",
      "start",
      "stop",
      "read",
      "close",
    ].includes(m.method)
  )
    return;
  try {
    let value = await connection[m.method](...m.args),
      transfer = [];
    if (m.method === "read") {
      const { descriptor, portDescriptor, ...batch } = value;
      value = batch;
      transfer = [batch.samples.values.buffer, batch.raw.buffer];
    }
    parentPort.postMessage(
      { type: "reply", id: m.id, value, closed: connection.closed },
      transfer,
    );
    if (m.method === "close") parentPort.close();
  } catch (e) {
    parentPort.postMessage({
      type: "reply",
      id: m.id,
      code: errorCode(e),
      reply: e?.reply,
      closed: connection.closed,
    });
  }
});
