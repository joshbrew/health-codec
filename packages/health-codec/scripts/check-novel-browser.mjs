import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Novel pedar/loadsol exports in a real browser module worker",
  resources: {
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/novel.mjs", import.meta.url),
    ),
  },
  proof: async function proof() {
    const { novelAsciiDevice } = await import("/core/local/novel.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      f = await import("/fixture.mjs");
    const p = createHealthApi({
      p: novelAsciiDevice(
        "pedar-asc-99",
        { pressure: true, profile: true },
        {
          source: f.source,
          chunkBytes: 19,
          open: () => new Blob([f.pedarBytes()]),
        },
      ),
    }).device("p");
    await p.start({});
    try {
      const r = await p.getPressure();
      if (
        r.status !== "ok" ||
        r.data.pressure.channels.length !== 198 ||
        r.data.pressure.channels[0].values[0] !== 0.25 ||
        r.raw.batch.header.geometry !== "not-present" ||
        !Number.isNaN(r.data.pressure.channels[2].values[0])
      )
        throw Error("pedar native");
    } finally {
      await p.disconnect();
    }
    const l = createHealthApi({
      l: novelAsciiDevice(
        "loadsol-ios-ascii",
        { force: true, accelerometer: true },
        {
          source: f.source,
          columns: f.loadsolColumns,
          batchRows: 1,
          open: () => new Blob([f.loadsolBytes()]),
        },
      ),
    }).device("l");
    await l.start({});
    try {
      const a = await l.getForce(),
        b = await l.getAccelerometer();
      if (
        a.status !== "ok" ||
        b.status !== "ok" ||
        a.data.force.channels[0].values[0] !== 1000.25 ||
        a.data.force.channels[3].times[0] !== 0.005 ||
        b.data.accelerometer.channels[0].times[0] !== 0.027 ||
        b.data.accelerometer.channels[0].column.unit !== "native-unspecified"
      )
        throw Error("independent clocks");
    } finally {
      await l.disconnect();
    }
    return {
      actualModuleWorker: true,
      incrementalBlob: true,
      pedar198Channels: true,
      loadsolIndependentClocks: true,
      nativeMasksAndValues: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.pedar198Channels, true);
    assert.equal(r.loadsolIndependentClocks, true);
  },
});
