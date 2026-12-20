import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "BioGraph bounded export browser worker",
  resources: {
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/biograph.mjs", import.meta.url),
    ),
  },
  proof: async function () {
    const { createHealthApi } = await import("/core/api/index.js"),
      { bioGraphDevice, openBioGraph } =
        await import("/core/files/biograph.js"),
      { fixture, source } = await import("/fixture.mjs");
    const f = fixture();
    let closes = 0;
    const board = createHealthApi({
      board: bioGraphDevice({
        source,
        metric: "ppg",
        unit: null,
        parser: { mode: "channel", chunkBytes: 1, expectedHeader: f.lines },
        blockRows: 2,
        open: () => ({
          input: new Blob([f.bytes]),
          close: () => {
            closes++;
          },
        }),
      }),
    }).device("board");
    await board.start({});
    const readings = [];
    for await (const r of board.stream("ppg")) readings.push(r);
    const header = board.api.connection().metadata(),
      bytes = await board.api.connection().readBytes(0, 1);
    await board.disconnect();
    const interval = await openBioGraph(
        new Blob([
          fixture({ mode: "interval", rows: [".25,800", ".25,810"] }).bytes,
        ]),
        { mode: "interval", chunkBytes: 2 },
      ),
      events = [];
    for await (const row of interval.rows())
      events.push([row.timeSeconds, row.value]);
    let wrongMode = false;
    try {
      await openBioGraph(f.bytes, { mode: "interval" });
    } catch (e) {
      wrongMode = e.code === "format";
    }
    return {
      actualModuleWorker: true,
      physicalHardware: false,
      optionalBackendsInstalled: 0,
      unicode: header.lines[2],
      values: readings.flatMap((r) => r.raw.rows.map((row) => row.value)),
      cells: readings[0].raw.rows[0].cells,
      rate: header.sampleRateHz,
      unit: readings[0].data.ppg.unit,
      done: readings.at(-1).raw.done,
      byte: bytes[0],
      events,
      wrongMode,
      closes,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.unicode, "Participant: Zoë 東京");
    assert.deepEqual(r.values, [1.25, -2.5, 0]);
    assert.deepEqual(r.cells, ["0.000", " +1.2500e+0 "]);
    assert.equal(r.rate, null);
    assert.equal(r.unit, null);
    assert.equal(r.done, true);
    assert.equal(r.byte, 239);
    assert.deepEqual(r.events, [
      [0.25, 800],
      [0.25, 810],
    ]);
    assert.equal(r.wrongMode, true);
    assert.equal(r.closes, 1);
  },
});
