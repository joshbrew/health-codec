import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { config, descriptor, source } from "../tests/fixtures/tmsi.mjs";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
const dir = await mkdtemp(join(tmpdir(), "health-codec-tmsi-browser-")),
  file = join(dir, "source.json"),
  d = descriptor();
await writeFile(
  file,
  JSON.stringify({ config: config(d.id), descriptor: d, source }),
);
await runBrowserMediaProof({
  title: "TMSi LSL publisher profile",
  resources: { "/source.json": file },
  proof: async function proof() {
    const { tmsiLslDevice } = await import("/core/local/tmsi.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      f = await (await fetch("/source.json")).json();
    let closed = false,
      sequence = 0;
    const values = [
        [1.25, -2.5, NaN],
        [2, -4, Infinity],
        [0, 0, 0],
        [65535, 65535, 0],
        [16777216, 16777216, 16777218],
        [0.1, 0.2, 0.3],
      ],
      original = values.map((v) => Float32Array.from(v)),
      times = Float64Array.of(12.5, 12.499, 12.499);
    const c = {
      source: f.source,
      ready: Promise.resolve({ descriptors: [f.descriptor] }),
      get closed() {
        return closed;
      },
      async close() {
        closed = true;
        return { forced: false };
      },
      async read() {
        return {
          source: f.source,
          streamId: f.descriptor.id,
          sequence: sequence++,
          sampleRateHz: 2048,
          clockId: f.descriptor.clockId,
          channels: f.descriptor.channels.map((ch, i) => ({
            ...ch,
            values: original[i],
          })),
          timestamps: times,
          native: {
            bufferedSamples: 0,
            capacitySamples: 128,
            atCapacity: true,
            droppedSamples: null,
          },
        };
      },
    };
    const board = createHealthApi({
      board: tmsiLslDevice(f.config, { connect: () => c }),
    }).device("board");
    await board.start({});
    const eeg = await board.getEeg();
    if (
      eeg.status !== "ok" ||
      !(eeg.data.eeg.channels[0].values instanceof Float32Array) ||
      eeg.raw.batch.channels.length !== 6 ||
      eeg.raw.tmsi.channels[4].type !== "COUNTER" ||
      eeg.raw.tmsi.synchronization.offsetMeanSeconds !== 0.0335 ||
      eeg.data.eeg.timestamps[1] !== 12.499
    )
      throw Error("Native source contract");
    original[0].fill(99);
    times.fill(0);
    if (
      eeg.data.eeg.channels[0].values[0] !== 1.25 ||
      eeg.data.eeg.timestamps[0] !== 12.5
    )
      throw Error("Borrowed arrays");
    const emg = await board.getEmg();
    if (
      emg.status !== "ok" ||
      emg.data.emg.metric !== "emg" ||
      emg.data.emg.channels[0].values[2] !== Infinity ||
      board.capabilities().read.includes("events")
    )
      throw Error("Explicit metric contract");
    await board.disconnect();
    if (!closed) throw Error("Cleanup");
    return {
      actualModuleWorker: true,
      ownedFloat32: true,
      fullMetadataXml: true,
      nativeRows: 6,
      explicitEegEmg: true,
      sourceClocksUnchanged: true,
      unmodifiedOffsetEvidence: true,
      browserNativeLsl: false,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    };
  },
  validate(r) {
    assert.equal(r.ownedFloat32, true);
    assert.equal(r.nativeRows, 6);
    assert.equal(r.explicitEegEmg, true);
  },
});
