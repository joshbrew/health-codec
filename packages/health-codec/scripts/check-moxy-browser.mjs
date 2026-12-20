import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Moxy converter worker proof",
  proof: async () => {
    const { createMoxyConverterDecoder } = await import("/core/local/moxy.js");
    const b = Uint8Array.of(
      33,
      49,
      65,
      64,
      66,
      64,
      67,
      64,
      68,
      64,
      69,
      72,
      67,
      79,
      78,
      75,
      67,
      74,
      13,
      10,
    );
    const d = createMoxyConverterDecoder({
      channels: [{ channel: 1, profile: 1 }],
    });
    let frames = 0,
      last;
    for (let i = 0; i < 10000; i++) {
      d.feed(b.subarray(0, 7), () => {});
      d.feed(b.subarray(7), (f) => {
        frames++;
        last = f;
        return false;
      });
    }
    d.finish();
    return {
      frames,
      thb: last.muscleOxygen.thb.raw,
      smo2: last.muscleOxygen.smo2.raw,
      pending: d.stats().pendingBytes,
      physicalHardware: false,
      backendDownloads: 0,
    };
  },
  validate: (r) => {
    assert.equal(r.frames, 10000);
    assert.equal(r.thb, 901);
    assert.equal(r.smo2, 654);
    assert.equal(r.pending, 0);
  },
});
