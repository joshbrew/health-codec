import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "NIRx observed source proof",
  resources: {
    "/nirx-fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/nirx.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { nirxDevice } = await import("/core/local/nirx.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      { config, descriptor, batch, source } = await import("/nirx-fixture.mjs");
    const raw = batch();
    let reads = 0,
      closes = 0;
    const native = {
      source,
      ready: Promise.resolve({ descriptors: [descriptor()] }),
      get closed() {
        return closes > 0;
      },
      async read() {
        return { ...raw, sequence: reads++ };
      },
      async close() {
        closes++;
        return { forced: false };
      },
      async clockCorrection() {
        return { offsetSeconds: 0.125 };
      },
    };
    const d = createHealthApi({
      head: nirxDevice(config(), { connect: () => native }),
    }).device("head");
    await d.start({});
    const setupReads = reads,
      stream = d.stream("nirs");
    let last;
    for (let i = 0; i < 16384; i++) {
      last = (await stream.next()).value;
      if (
        last.status !== "ok" ||
        last.raw.timestamps !== raw.timestamps ||
        last.data.nirs.channels[0].values !== raw.channels[0].values
      )
        throw Error("raw identity/clock");
    }
    await stream.return();
    const before = reads;
    await new Promise((r) => setTimeout(r, 20));
    const idleReads = reads - before,
      offset = (await d.api.connection().clockCorrection()).offsetSeconds;
    await d.disconnect();
    return {
      frames: reads,
      closes,
      setupReads,
      idleReads,
      rawChannels: last.raw.channels.length,
      selectedChannels: last.data.nirs.channels.length,
      xml: last.data.nirs.nirs.descriptor.metadata.xml,
      zero: last.raw.channels[0].values[0],
      nan: Number.isNaN(last.raw.channels[1].values[0]),
      infinity: last.raw.channels[1].values[1] === Infinity,
      nativeLossUnknown: last.raw.native.droppedSamples === null,
      offset,
      physicalHardware: false,
      backendsInstalled: 0,
    };
  },
  validate: (r) => {
    assert.equal(r.frames, 16384);
    assert.equal(r.closes, 1);
    assert.equal(r.setupReads, 0);
    assert.equal(r.idleReads, 0);
    assert.equal(r.rawChannels, 4);
    assert.equal(r.selectedChannels, 2);
    assert.match(r.xml, /東京/);
    assert.equal(r.zero, 0);
    for (const k of ["nan", "infinity", "nativeLossUnknown"])
      assert.equal(r[k], true);
    assert.equal(r.offset, 0.125);
  },
});
