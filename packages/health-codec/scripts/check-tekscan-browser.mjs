import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Tekscan native movie export reader",
  resources: {
    "/tekscan-fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/tekscan.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { openTekscanMovie } = await import("/core/files/tekscan.js"),
      { source, expected, movie } = await import("/tekscan-fixture.mjs");
    const text = movie({ extra: ["VENDOR_TAG Zoë 東京"] }),
      blob = new Blob([text]),
      c = await openTekscanMovie(blob, { source, expected, chunkBytes: 7 });
    try {
      const first = await c.read(),
        second = await c.read();
      return {
        nativeBlobInput: true,
        unicodeMetadata:
          c.metadata().fields.find((f) => f.key === "VENDOR_TAG").value ===
          "Zoë 東京",
        nativeB: first.frame.cells[0] === "B",
        zero: first.frame.cells[1],
        negativeZero: Object.is(first.frame.cells[2], -0),
        nan: Number.isNaN(first.frame.cells[4]),
        infinity: first.frame.cells[5] === Infinity,
        bigintExact: second.frame.cells[0] === 9007199254740993n,
        blank: second.frame.cells[2] === "",
        nativeUnit: first.header.unit,
        explicitElapsed: first.frame.elapsedSeconds,
        missingElapsed: second.frame.elapsedSeconds === undefined,
        eof: second.done && (await c.read()) === null,
        rawRow: first.frame.rawRows[0],
        optionalBackendsInstalled: 0,
        physicalHardware: false,
      };
    } finally {
      await c.close();
    }
  },
  validate: (r) => {
    for (const k of [
      "nativeBlobInput",
      "unicodeMetadata",
      "nativeB",
      "negativeZero",
      "nan",
      "infinity",
      "bigintExact",
      "blank",
      "missingElapsed",
      "eof",
    ])
      assert.equal(r[k], true, k);
    assert.equal(r.zero, 0);
    assert.equal(r.explicitElapsed, 0);
    assert.equal(r.nativeUnit, "PSI");
    assert.equal(r.rawRow, "B,0,-0");
  },
});
