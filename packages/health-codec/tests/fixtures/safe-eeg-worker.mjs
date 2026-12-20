import { parentPort, workerData } from "node:worker_threads";
import { createBrainAliveDecoder } from "../../dist/local/brainalive.js";
import { createAavaaV3Decoder } from "../../dist/local/aavaa.js";
const bytes = new Uint8Array(workerData.bytes);
if (workerData.kind === "brainalive") {
  const r = createBrainAliveDecoder().decode(bytes);
  parentPort.postMessage(
    { raw: r.raw, counts: r.eeg.counts, motion: r.accelerometer.counts },
    [r.raw.buffer, r.eeg.counts.buffer, r.accelerometer.counts.buffer],
  );
} else {
  const r = createAavaaV3Decoder(workerData.format).decodeFrames(bytes);
  parentPort.postMessage(
    { raw: r.raw, values: r.electrical.values, ticks: r.ticks },
    [r.raw.buffer, r.electrical.values.buffer, r.ticks.buffer],
  );
}
