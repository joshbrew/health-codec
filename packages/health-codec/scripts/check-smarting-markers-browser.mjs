import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "SMARTING opaque marker module worker",
  resources: {
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/smarting.mjs", import.meta.url),
    ),
  },
  proof: async function () {
    const { createHealthApi } = await import("/core/api/index.js"),
      { smartingLslMarkerSourceDevice } =
        await import("/core/local/smarting.js"),
      { markerFixture, markerBatch, Connection } = await import("/fixture.mjs"),
      outputs = {};
    for (const format of ["string", "int32"]) {
      const { config, descriptor } = markerFixture(format),
        board = createHealthApi({
          board: smartingLslMarkerSourceDevice(config, {
            connect: () =>
              new Connection(descriptor, [markerBatch(descriptor)]),
          }),
        }).device("board");
      await board.start({});
      const r = await board.getEvents();
      if (r.status !== "ok") throw Error("Read failed");
      outputs[format] = {
        codes: r.data.events.map((e) => e.code.value),
        timestamps: r.data.events.map((e) => e.clock.value),
        rawType:
          format === "string"
            ? Array.isArray(r.raw.batch.channels[0].values)
            : r.raw.batch.channels[0].values instanceof Int32Array,
        xml: r.raw.smarting.descriptor.metadata.xml.includes(
          "opaque-marker-text",
        ),
      };
      await board.disconnect();
    }
    return {
      actualModuleWorker: true,
      outputs,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.deepEqual(r.outputs.string.codes, [
      "",
      "0",
      "0",
      " 01 ",
      "α\0🙂",
      '{"x":1}',
    ]);
    assert.deepEqual(
      r.outputs.int32.codes,
      [0, 16777217, -2147483648, 2147483647, 9, 9],
    );
    for (const output of Object.values(r.outputs)) {
      assert.equal(output.rawType, true);
      assert.equal(output.xml, true);
      assert.deepEqual(output.timestamps, [15.5, 15.25, 15.25, 14, 14, 14]);
    }
  },
});
