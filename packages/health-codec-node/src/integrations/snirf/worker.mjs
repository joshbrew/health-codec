import { parentPort, workerData } from "node:worker_threads";
import { stat } from "node:fs/promises";
import { openSnirf } from "health-codec/files/snirf";
import { openHdf5 } from "./hdf5.mjs";
let recording;
const sent = new Set(),
  codes = new Set([
    "input",
    "schema",
    "bounds",
    "version",
    "ambiguous-time",
    "closed",
    "busy",
    "aborted",
    "backend",
  ]);
const code = (e) => (codes.has(e?.code) ? e.code : "backend");
try {
  const info = await stat(workerData.path);
  if (!info.isFile() || info.size > workerData.maxFileBytes)
    throw Object.assign(new Error(), { code: "bounds" });
  recording = await openSnirf(
    await openHdf5(workerData.path),
    workerData.options,
  );
  parentPort.postMessage({ type: "ready", manifest: recording.manifest });
} catch (e) {
  parentPort.postMessage({ type: "failed", code: code(e) });
  parentPort.close();
}
parentPort.on("message", async (m) => {
  if (
    !recording ||
    !m ||
    !Number.isSafeInteger(m.id) ||
    !["readData", "readAux", "readStim", "readDataset", "close"].includes(
      m.method,
    )
  )
    return;
  try {
    const result = await recording[m.method](...m.args),
      transfer = new Set();
    let value = result;
    if (m.method === "readData") {
      transfer.add(result.samples.values.buffer);
      transfer.add(result.time.values.buffer);
      const { probe, measurements, dataOffset, name, subject, ...data } =
          result,
        ref = result.path;
      const metadata = sent.has(ref)
        ? undefined
        : { probe, measurements, dataOffset, name };
      sent.add(ref);
      value = {
        ...data,
        subjectPath: subject.path,
        metadata,
        metadataRef: ref,
      };
    } else if (m.method === "readAux" || m.method === "readStim") {
      const { subject, ...data } = result;
      value = { ...data, subjectPath: subject.path };
      if (result.samples) {
        transfer.add(result.samples.values.buffer);
        transfer.add(result.time.values.buffer);
      }
      if (result.data) transfer.add(result.data.values.buffer);
    } else if (m.method === "readDataset") {
      const collect = (v) => {
        if (ArrayBuffer.isView(v)) transfer.add(v.buffer);
        else if (Array.isArray(v)) v.forEach(collect);
      };
      collect(result);
    }
    parentPort.postMessage({ type: "reply", id: m.id, value }, [...transfer]);
    if (m.method === "close") parentPort.close();
  } catch (e) {
    parentPort.postMessage({ type: "reply", id: m.id, code: code(e) });
  }
});
