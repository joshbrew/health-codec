import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "HeartMath checked native session browser worker",
  resources: {
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/heartmath-emdb.mjs", import.meta.url),
    ),
  },
  proof: async function () {
    const { createHealthApi } = await import("/core/api/index.js"),
      { emWaveSessionDevice, openEmWaveSession } =
        await import("/core/files/heartmath-emdb.js"),
      { fixture, source } = await import("/fixture.mjs");
    const results = {};
    for (const endian of [0, 1]) {
      const f = fixture({ endian });
      for (const field of [
        "Pulse",
        "LiveIBI",
        "SampledIBI",
        "ArtifactFlag",
        "AccumZoneScore",
        "ZoneScore",
        "EntrainmentParameter",
        "Free3",
        "PowerSpectrum",
      ])
        f.input.row[field] = new Blob([f.input.row[field]]);
      let closes = 0;
      const board = createHealthApi({
        board: emWaveSessionDevice({
          source,
          parser: { expected: f.expected, blockElements: 2 },
          ibiUnit: null,
          sampledIbiRateHz: null,
          ppg: true,
          open: () => ({
            input: f.input,
            close: () => {
              closes++;
            },
          }),
        }),
      }).device("board");
      await board.start({});
      const all = [];
      for await (const r of board.stream("hrv")) all.push(r);
      const h = board.api.connection().metadata();
      await board.disconnect();
      results[endian] = {
        live: all.flatMap((r) => [...r.data.hrv.liveIbi.native.values]),
        pulse: all.flatMap((r) => [...r.raw.tracks.Pulse.values]),
        flags: [...all[0].raw.tracks.ArtifactFlag.values],
        ep: [...all[0].raw.tracks.EntrainmentParameter.values],
        unit: all[0].data.hrv.liveIbi.unit,
        rate: all[0].data.hrv.sampledIbi.sampleRateHz,
        independentClocks:
          all[0].data.hrv.liveIbi.clockId !==
          all[0].data.hrv.sampledIbi.clockId,
        unicode: h.native.Title,
        nativeId: String(h.native.TestRecID),
        done: all.at(-1).raw.done,
        closes,
      };
    }
    const f = fixture();
    f.input.row.Endian = 2;
    let rejected = false;
    try {
      openEmWaveSession(f.input, { expected: f.expected });
    } catch (e) {
      rejected = e.code === "unsupported";
    }
    return {
      actualModuleWorker: true,
      physicalHardware: false,
      vendorDatabase: false,
      optionalBackendsInstalled: 0,
      results,
      invalidByteOrderRejected: rejected,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.invalidByteOrderRejected, true);
    for (const p of Object.values(r.results)) {
      assert.deepEqual(p.live, [800, 0, -1, 2147483647, -2147483648]);
      assert.deepEqual(p.pulse, [0, 1, 65535, 42, 7]);
      assert.deepEqual(p.flags, [0, -1]);
      assert.deepEqual(p.ep, [12345, -2]);
      assert.equal(p.unit, null);
      assert.equal(p.rate, null);
      assert.equal(p.independentClocks, true);
      assert.equal(p.unicode, "Zoë 東京");
      assert.equal(p.nativeId, "9007199254740993");
      assert.equal(p.done, true);
      assert.equal(p.closes, 1);
    }
  },
});
