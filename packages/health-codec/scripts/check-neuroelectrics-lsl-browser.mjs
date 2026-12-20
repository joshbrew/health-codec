import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "NIC LSL profile worker",
  resources: {
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/neuroelectrics-lsl.mjs", import.meta.url),
    ),
  },
  proof: async function proof() {
    const { createHealthApi } = await import("/core/api/index.js"),
      { neuroelectricsLslSourceDevice } =
        await import("/core/local/neuroelectrics-lsl.js"),
      { fixture, Connection } = await import("/fixture.mjs");
    const outputs = {};
    for (const kind of ["eeg", "accelerometer", "events", "quality"]) {
      const { config, descriptor } = fixture(kind),
        c = new Connection(descriptor),
        board = createHealthApi({
          board: neuroelectricsLslSourceDevice(config, { connect: () => c }),
        }).device("board");
      await board.start({});
      const getter = {
          eeg: "getEeg",
          accelerometer: "getAccelerometer",
          events: "getEvents",
          quality: "getProfile",
        }[kind],
        r = await board[getter]();
      if (r.status !== "ok") throw Error("Read failed");
      outputs[kind] = {
        timestamps: [...r.raw.batch.timestamps],
        int32: r.raw.batch.channels[0].values instanceof Int32Array,
        float32: r.raw.batch.channels[0].values instanceof Float32Array,
        xml: r.raw.neuroelectrics.descriptor.metadata.xml.includes(
          "preserve-extension",
        ),
        ...(kind === "events"
          ? { codes: r.data.events.map((e) => e.code.value) }
          : {}),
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
    assert.deepEqual(r.outputs.events.codes, [16777217, 0, -2147483648]);
    assert.ok(r.outputs.events.int32);
    for (const p of Object.values(r.outputs))
      assert.deepEqual(p.timestamps, [12.5, 12.4, 12.4]);
  },
});
