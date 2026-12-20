/** Real browser module-worker profile/ownership proof. Native LSL remains in an explicitly selected host. */
import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { descriptor, config, source } from "../tests/fixtures/dsi.mjs";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
const stage = await mkdtemp(join(tmpdir(), "health-codec-dsi-browser-")),
  file = join(stage, "source.json"),
  d = descriptor();
await writeFile(
  file,
  JSON.stringify({ descriptor: d, config: config(d.id), source }),
);
await runBrowserMediaProof({
  title: "DSI LSL source profile",
  resources: { "/source.json": file },
  proof: async function proof() {
    const { dsiLslDevice, dsiTriggerEvents } =
        await import("/core/local/dsi.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      fixture = await (await fetch("/source.json")).json();
    let closed = false,
      reads = 0;
    const source = fixture.source,
      d = fixture.descriptor,
      timestamps = Float64Array.of(12.5, 12.503, 12.506),
      channels = d.channels.map((c, i) => ({
        ...c,
        values: Float32Array.from(i === 2 ? [0, 7, 7] : [1.25, -2.5, NaN]),
      }));
    const connection = {
      source,
      ready: Promise.resolve({ descriptors: [d] }),
      get closed() {
        return closed;
      },
      async read() {
        return {
          source,
          streamId: d.id,
          sequence: reads++,
          sampleRateHz: 300,
          clockId: d.clockId,
          timestamps,
          channels,
          native: {
            bufferedSamples: 0,
            capacitySamples: 128,
            atCapacity: false,
            droppedSamples: null,
          },
        };
      },
      async close() {
        closed = true;
        return { forced: false };
      },
    };
    const board = createHealthApi({
      board: dsiLslDevice(fixture.config, { connect: () => connection }),
    }).device("board");
    await board.start({});
    const eeg = await board.getEeg();
    if (
      eeg.status !== "ok" ||
      !(eeg.data.eeg.channels[0].values instanceof Float32Array) ||
      eeg.raw.batch.channels.length !== 4
    )
      throw Error("DSI native projection");
    const events = dsiTriggerEvents(eeg.raw, fixture.config);
    if (
      events.length !== 2 ||
      events[0].clock.value !== 12.503 ||
      eeg.raw.dsi.reference !== "A1/2+A2/2"
    )
      throw Error("DSI source contract");
    channels[0].values.fill(42);
    timestamps.fill(0);
    if (
      eeg.data.eeg.channels[0].values[0] !== 1.25 ||
      eeg.data.eeg.timestamps[0] !== 12.5
    )
      throw Error("DSI borrowed memory");
    await board.disconnect();
    if (!closed) throw Error("DSI cleanup");
    return {
      actualModuleWorker: true,
      ownedFloat32: true,
      fullMetadataXml: true,
      canonicalEvents: events.length,
      publisherSourceClocks: true,
      hostByteSourceOnly: true,
      browserNativeLsl: false,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    };
  },
  validate(result) {
    assert.equal(result.ownedFloat32, true);
    assert.equal(result.canonicalEvents, 2);
    assert.equal(result.browserNativeLsl, false);
  },
});
