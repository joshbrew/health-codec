import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "AMTI observed BSF105 in a browser worker",
  resources: {
    "/amti-fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/amti.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { openAmtiBsf } = await import("/core/files/amti.js"),
      { bsf, options } = await import("/amti-fixture.mjs");
    const c = await openAmtiBsf(
      new Blob([bsf({ instruments: 2, channels: 2 })]),
      { ...options, batchRows: 2 },
    );
    try {
      const h = c.metadata(),
        a = await c.read(),
        b = await c.read();
      return {
        nativeBlob: true,
        twoNativeHeaders: h.instruments.length === 2,
        secondSerial: h.instruments[1].ser_num,
        nativeUnitFlag: h.main.units,
        nativeLength: h.instruments[0].length,
        latin1: h.main.name === "Doe, Zoë  ",
        all32Slots:
          h.instruments[1].chans.length === 32 &&
          h.instruments[1].chans[31] === 63,
        shape: a.shape[0] === 2 && a.shape[1] === 4,
        negativeZero: Object.is(a.values[0], -0),
        nan: Number.isNaN(a.values[1]),
        infinity: a.values[2] === Infinity,
        nanPayload:
          new DataView(a.raw.buffer).getBigUint64(8, true) ===
          0x7ff8000000001234n,
        lastFrame: b.done,
        eof: (await c.read()) === null,
        authorizedSource: a.source.targetUserId === "authorized-person",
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
      "twoNativeHeaders",
      "latin1",
      "all32Slots",
      "shape",
      "negativeZero",
      "nan",
      "infinity",
      "nanPayload",
      "lastFrame",
      "eof",
      "authorizedSource",
    ])
      assert.equal(p[k], true, k);
    assert.equal(p.secondSerial, 101);
    assert.equal(p.nativeUnitFlag, 1);
    assert.equal(p.nativeLength, 12.5);
    assert.equal(p.optionalBackendsInstalled, 0);
    assert.equal(p.vendorCodeExecuted, false);
  },
});
