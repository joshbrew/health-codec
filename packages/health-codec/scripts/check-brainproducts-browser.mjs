/** Original reference vectors in a real browser module worker; no raw browser TCP claim. */
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "BrainVision RDA worker protocol proof",
  resources: {
    "/vectors.json": fileURLToPath(
      new URL("../tests/fixtures/rda-reference.json", import.meta.url),
    ),
  },
  proof: async function proof() {
    const { createRdaDecoder, rdaMicrovolts, brainProductsDevice } =
      await import("/core/local/brainproducts.js");
    const { createHealthApi } = await import("/core/api/index.js"),
      { vectors, int16Vectors } = await (await fetch("/vectors.json")).json();
    const cases = [
      ...vectors.map((v) => ({ ...v, format: "float32" })),
      ...int16Vectors.map((v) => ({ ...v, format: "int16" })),
    ];
    const equal = (a, b) => {
      if (JSON.stringify(a) !== JSON.stringify(b))
        throw Error("RDA reference mismatch");
    };
    for (const vector of cases) {
      const p = createRdaDecoder({ format: vector.format }),
        records = [];
      for (const byte of vector.raw)
        p.feed(Uint8Array.of(byte), (r) => {
          records.push(r);
        });
      p.finish();
      equal([...records[1].samples], vector.samples);
      equal(
        rdaMicrovolts(records[1]).map((v) => [...v]),
        vector.microvolts,
      );
      equal(records[2].continuity.kind, "contiguous");
      equal(records[1].markers[1].points, 10);
    }
    for (const vector of [cases[2], cases[7]]) {
      let closed = false,
        reads = 0;
      const port = {
        ready: Promise.resolve(),
        get closed() {
          return closed;
        },
        async read() {
          if (reads++) throw Error("Unexpected prefetch");
          return { bytes: Uint8Array.from(vector.raw), receivedTimeMs: 1234 };
        },
        async close() {
          closed = true;
          return { forced: false };
        },
      };
      const board = createHealthApi({
        board: brainProductsDevice({
          format: vector.format,
          source: {
            targetUserId: "worker-owner",
            connectionId: "rda-browser",
            deviceId: "original-source",
            transport: "host-byte-port",
          },
          openPort: () => port,
        }),
      }).device("board");
      await board.start({});
      const result = await board.getEeg();
      if (result.status !== "ok") throw Error("Common RDA failure");
      equal([...result.data.eeg.samples], vector.samples);
      equal(result.raw.source.targetUserId, "worker-owner");
      if (
        !(
          result.data.eeg.samples instanceof
          (vector.format === "int16" ? Int16Array : Float32Array)
        )
      )
        throw Error("Native type lost");
      await board.disconnect();
      if (!closed) throw Error("Source leak");
    }
    return {
      actualModuleWorker: true,
      browserCompatibleDecoder: true,
      oneByteFragments: true,
      referenceVectors: cases.length,
      formats: ["float32", "int16"],
      commonTypedHandle: true,
      originalHostBytePort: true,
      rawBrowserTcp: false,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    };
  },
  validate(result) {
    assert.equal(result.actualModuleWorker, true);
    assert.equal(result.referenceVectors, 10);
    assert.deepEqual(result.formats, ["float32", "int16"]);
    assert.equal(result.commonTypedHandle, true);
    assert.equal(result.rawBrowserTcp, false);
  },
});
