import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  infoText,
  easyText,
  layout,
} from "../tests/fixtures/neuroelectrics.mjs";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
const stage = await mkdtemp(
    join(tmpdir(), "health-codec-neuroelectrics-browser-"),
  ),
  file = join(stage, "source.json");
await writeFile(file, JSON.stringify({ infoText, easyText, layout }));
await runBrowserMediaProof({
  title: "Neuroelectrics finite recording",
  resources: { "/source.json": file },
  proof: async function proof() {
    const { readNeuroelectricsInfo, neuroelectricsDevice } =
        await import("/core/local/neuroelectrics.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      f = await (await fetch("/source.json")).json();
    const board = createHealthApi({
      board: neuroelectricsDevice(
        { ...f.layout, info: readNeuroelectricsInfo(f.infoText) },
        {
          open: () => new Blob([f.easyText]).stream(),
          read: { batchSamples: 2 },
        },
      ),
    }).device("board");
    await board.start({});
    const first = await board.getEeg();
    if (
      first.status !== "ok" ||
      !(first.data.eeg.channels[0].values instanceof Float64Array) ||
      first.data.eeg.channels[0].values[0] !== 1.25 ||
      first.raw.columns.length !== 8 ||
      first.raw.rows[0].cells[0] !== "001.25"
    )
      throw Error("Native columns/lexemes");
    const markers = board.api.events(first.raw),
      motion = await board.getAccelerometer();
    if (
      markers[0].code.value !== 255 ||
      markers[0].clock.timeMs !== 1724760000002 ||
      motion.status !== "ok" ||
      motion.data.accelerometer.sampleRateHz !== 100 ||
      first.raw.layout.info.text !== f.infoText
    )
      throw Error("Metadata/events/independent rate");
    let samples = 0,
      batches = 0;
    for await (const r of board.stream("eeg")) {
      if (r.status !== "ok") throw Error("Finite source failure");
      samples += r.raw.sampleCount;
      batches++;
    }
    await board.disconnect();
    if (samples !== 3 || batches !== 2) throw Error("Finite EOF");
    return {
      actualModuleWorker: true,
      ownedFloat64: true,
      fullNativeColumns: 8,
      originalCompanionText: true,
      exactNumericLexemes: true,
      sourceUnixClocks: true,
      separateMotionRate: true,
      finiteEof: true,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    };
  },
  validate(r) {
    assert.equal(r.ownedFloat64, true);
    assert.equal(r.finiteEof, true);
    assert.equal(r.fullNativeColumns, 8);
  },
});
