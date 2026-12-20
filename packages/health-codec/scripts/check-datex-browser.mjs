import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title:
    "Passive Datex record and split serial framing in a browser module worker",
  resources: {
    "/datex-fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/datex.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { decodeDatexRecord, createDatexFramer } =
        await import("/core/clinical/datex.js"),
      { options, record, serial } = await import("/datex-fixture.mjs");
    const raw = record(),
      frame = serial(raw),
      f = createDatexFramer(options),
      out = [];
    for (const b of frame) out.push(...f.push(Uint8Array.of(b)));
    f.finish();
    const d = decodeDatexRecord(raw, options),
      w = out[0].record.subrecords[0];
    if (w.kind !== "waveform" || d.header.timeSeconds !== 0xfedcba98)
      throw Error("Native record lost");
    return {
      raw: d.raw,
      samples: w.samples,
      status: w.status,
      name: w.name,
      buffered: f.stats().bufferedBytes,
    };
  },
  validate: (value) => {
    assert.ok(value.raw instanceof Uint8Array);
    assert.ok(value.samples instanceof Int16Array);
    assert.deepEqual([...value.samples], [1, -2, 125, 126]);
    assert.equal(value.status, 0x8001);
    assert.equal(value.name, "PLETH");
    assert.equal(value.buffered, 0);
    Object.assign(value, {
      actualModuleWorker: true,
      rawTypedBytes: true,
      signedWords: true,
      splitEscapes: true,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    });
    for (const key of ["raw", "samples", "status", "name", "buffered"])
      delete value[key];
  },
});
