import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { config, descriptor, source } from "../tests/fixtures/brainaccess.mjs";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
const stage = await mkdtemp(
    join(tmpdir(), "health-codec-brainaccess-browser-"),
  ),
  file = join(stage, "source.json"),
  c = config();
await writeFile(
  file,
  JSON.stringify({ config: c, descriptor: descriptor(c), source }),
);
await runBrowserMediaProof({
  title: "BrainAccess EEG/contact/motion profile",
  resources: { "/source.json": file },
  proof: async function proof() {
    const { brainAccessLslDevice } = await import("/core/local/brainaccess.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      f = await (await fetch("/source.json")).json();
    let closed = false,
      sequence = 0;
    const arrays = f.descriptor.channels.map((ch, i) =>
        Float32Array.from(i >= 8 ? [1, 1, 0] : [1.25 + i, -2.5, NaN]),
      ),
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
          sampleRateHz: 250,
          clockId: f.descriptor.clockId,
          channels: f.descriptor.channels.map((ch, i) => ({
            ...ch,
            values: arrays[i],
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
      board: brainAccessLslDevice(f.config, { connect: () => c }),
    }).device("board");
    await board.start({});
    const eeg = await board.getEeg();
    if (
      eeg.status !== "ok" ||
      !(eeg.data.eeg.channels[0].contact instanceof Float32Array) ||
      eeg.data.eeg.channels[0].contact[2] !== 0 ||
      eeg.data.eeg.outputMode !== "normal" ||
      eeg.raw.batch.channels.length !== 10 ||
      eeg.raw.brainaccess.gapFill !== "not-advertised"
    )
      throw Error("EEG/contact/native provenance");
    arrays[0].fill(99);
    arrays[8].fill(1);
    times.fill(0);
    if (
      eeg.data.eeg.channels[0].values[0] !== 1.25 ||
      eeg.data.eeg.channels[0].contact[2] !== 0 ||
      eeg.data.eeg.timestamps[0] !== 12.5
    )
      throw Error("Owned source arrays");
    const accel = await board.getAccelerometer(),
      gyro = await board.getGyroscope();
    if (
      accel.status !== "ok" ||
      accel.data.accelerometer.unit !== "m/s^2" ||
      gyro.status !== "ok" ||
      gyro.data.gyroscope.unit !== "deg/s"
    )
      throw Error("Motion types/units");
    await board.disconnect();
    if (!closed) throw Error("Cleanup");
    return {
      actualModuleWorker: true,
      ownedFloat32: true,
      pairedContactFlags: true,
      explicitNormalMode: true,
      motionGetters: 2,
      rawNativeRows: 10,
      sourceClocks: true,
      unknownGapFillPreserved: true,
      browserNativeLsl: false,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    };
  },
  validate(r) {
    assert.equal(r.pairedContactFlags, true);
    assert.equal(r.motionGetters, 2);
    assert.equal(r.rawNativeRows, 10);
  },
});
