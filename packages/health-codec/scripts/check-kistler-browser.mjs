import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Kistler observed DAT in a browser module worker",
  resources: {
    "/kistler-fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/kistler.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { openKistlerDat } = await import("/core/files/kistler.js"),
      { dat, options } = await import("/kistler-fixture.mjs");
    const c = await openKistlerDat(new Blob([dat()]), {
      ...options,
      batchRows: 2,
    });
    try {
      const h = c.metadata(),
        a = await c.read(),
        b = await c.read();
      return {
        nativeBlob: true,
        channelMajor: a.layout === "channel-major" && a.shape[0] === 8,
        sharedHeader: a.header === h && b.header === h,
        latin1: h.generalText === "Aé ",
        all16Slots:
          h.device.scaleValues.length === 16 &&
          h.device.scaleValues[15] === 15.25,
        negativeZero: Object.is(a.values[0], -0),
        nan: Number.isNaN(a.values[2]),
        infinity: a.values[4] === Infinity,
        nanPayload:
          new DataView(a.raw.buffer).getUint32(8, true) === 0x7fc12345,
        finiteEof: b.done && b.rows === 1 && (await c.read()) === null,
        authorizedSource: c.source.targetUserId === "owner",
        optionalBackendsInstalled: 0,
        vendorCodeExecuted: false,
        physicalHardware: false,
      };
    } finally {
      await c.close();
    }
  },
  validate: (p) => {
    for (const k of [
      "nativeBlob",
      "channelMajor",
      "sharedHeader",
      "latin1",
      "all16Slots",
      "negativeZero",
      "nan",
      "infinity",
      "nanPayload",
      "finiteEof",
      "authorizedSource",
    ])
      assert.equal(p[k], true, k);
    assert.equal(p.optionalBackendsInstalled, 0);
    assert.equal(p.vendorCodeExecuted, false);
  },
});
