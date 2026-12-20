import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "NEDF native word reader",
  resources: {
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/neuroelectrics-nedf.mjs", import.meta.url),
    ),
  },
  proof: async function proof() {
    const { fixture, source } = await import("/fixture.mjs"),
      { openNeuroelectricsNedf, neuroelectricsNedfDevice } =
        await import("/core/files/neuroelectrics-nedf.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      f = fixture(),
      file = await openNeuroelectricsNedf(new Blob([f.bytes]), {
        batchSamples: 5,
      });
    let samples = 0,
      words = [];
    for await (const block of file.blocks()) {
      samples += block.sampleCount;
      words.push(...block.eeg[0].values);
    }
    const board = createHealthApi({
      board: neuroelectricsNedfDevice({
        source,
        accelerometer: true,
        open: () => ({ input: new Blob([f.bytes]) }),
        parser: { batchSamples: 5 },
      }),
    }).device("board");
    await board.start({});
    const r = await board.getEeg();
    if (r.status !== "ok") throw Error("read");
    const result = {
      actualModuleWorker: true,
      samples,
      words,
      expected: f.eeg[0],
      int32: r.raw.block.eeg[0].values instanceof Int32Array,
      int16: r.raw.block.accelerometer.channels[0].values instanceof Int16Array,
      uint32: r.raw.block.markers instanceof Uint32Array,
      start: String(r.raw.header.startTimestampMs),
      headerBytes: board.api.connection().headerBytes().length,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    };
    await board.disconnect();
    return result;
  },
  validate: (r) => {
    assert.deepEqual(r.words, r.expected);
    assert.equal(r.samples, 12);
    assert.ok(r.int32 && r.int16 && r.uint32);
    assert.equal(r.start, "1724760000000");
    assert.equal(r.headerBytes, 10240);
  },
});
