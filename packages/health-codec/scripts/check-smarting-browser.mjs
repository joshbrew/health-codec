import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "SMARTING host-pinned numeric LSL module worker",
  resources: {
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/smarting.mjs", import.meta.url),
    ),
  },
  proof: async function () {
    const { createHealthApi } = await import("/core/api/index.js"),
      { smartingLslSourceDevice } = await import("/core/local/smarting.js"),
      { fixture, Connection } = await import("/fixture.mjs"),
      results = {};
    for (const format of ["float32", "double64"]) {
      const { config, descriptor } = fixture(format),
        board = createHealthApi({
          board: smartingLslSourceDevice(config, {
            connect: () => new Connection(descriptor),
          }),
        }).device("board");
      await board.start({});
      const r = await board.getEeg();
      if (r.status !== "ok") throw Error("Read failed");
      results[format] = {
        first: r.raw.batch.channels[0].values[0],
        float64: r.raw.batch.channels[0].values instanceof Float64Array,
        nativeRows: r.raw.batch.channels.length,
        eegOrder: r.data.eeg.channels.map((c) => c.key),
        timestamps: [...r.raw.batch.timestamps],
        xml: r.raw.smarting.descriptor.metadata.xml.includes(
          "preserve-original",
        ),
      };
      await board.disconnect();
    }
    return {
      actualModuleWorker: true,
      results,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.results.double64.first, 16777217);
    assert.equal(r.results.double64.float64, true);
    assert.equal(r.results.float32.first, 16777216);
    for (const result of Object.values(r.results)) {
      assert.equal(result.nativeRows, 12);
      assert.equal(result.xml, true);
      assert.deepEqual(result.eegOrder, ["channel:1", "channel:0"]);
      assert.deepEqual(result.timestamps, [15.5, 15.25, 15.25]);
    }
  },
});
