import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "MetaWear worker codec/common session proof",
  resources: {
    "/reference.json": fileURLToPath(
      new URL("../tests/fixtures/metawear-reference.json", import.meta.url),
    ),
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/metawear.mjs", import.meta.url),
    ),
  },
  proof: async function proof() {
    const { decodeMetaWearPacket, metaWearDevice } =
        await import("/core/local/metawear.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      { MetaWearLink, source } = await import("/fixture.mjs"),
      reference = await (await fetch("/reference.json")).json();
    for (const v of reference) {
      const p = decodeMetaWearPacket(Uint8Array.from(v.bytes), v.context);
      if (p.kind !== v.kind) throw Error("vector");
    }
    const link = new MetaWearLink(),
      board = createHealthApi({
        board: metaWearDevice(
          { activity: true, temperature: 2 },
          {
            profile: "metawear-1",
            source,
            expectedDeviceId: "selected",
            openLink: () => link,
            acquisition: {
              fusion: {
                mode: "ndof",
                rangeG: 4,
                rangeDps: 500,
                outputs: ["quaternion", "gravity"],
              },
            },
            timeoutMs: 1000,
          },
        ),
      }).device("board");
    await board.start({});
    try {
      link.emit(reference.find((v) => v.name === "fusion-7").bytes);
      const q = await board.getActivity();
      if (
        q.status !== "ok" ||
        q.data.activity.fields.join() !== "w,x,y,z" ||
        q.data.activity.values[0] !== 1.25
      )
        throw Error("quaternion");
      link.emit(reference.find((v) => v.name === "float-bits").bytes);
      const f = await board.getActivity();
      if (
        f.status !== "ok" ||
        !Object.is(f.data.activity.values[0], -0) ||
        f.data.activity.finite[1] !== 0 ||
        new DataView(f.raw.packet.raw.buffer).getUint32(6, true) !== 0x7fc01234
      )
        throw Error("bits");
      const t = await board.getTemperature();
      if (
        t.status !== "ok" ||
        t.data.temperature.driver !== 3 ||
        t.data.temperature.value !== 25
      )
        throw Error("temperature");
      return {
        actualModuleWorker: true,
        independentVectors: reference.length,
        typedFusionTemperature: true,
        exactFloatBits: true,
        optionalBackends: 0,
        physicalHardware: false,
      };
    } finally {
      await board.disconnect();
    }
  },
  validate: (e) => {
    assert.equal(e.independentVectors, 30);
    assert.equal(e.actualModuleWorker, true);
    assert.equal(e.exactFloatBits, true);
  },
});
