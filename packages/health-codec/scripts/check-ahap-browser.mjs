import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Apple native AHAP codec worker",
  resources: {
    "/ahap-proof.mjs": new URL("../tests/ahap-proof.mjs", import.meta.url),
  },
  proof: async function () {
    const { proveAhap } = await import("/ahap-proof.mjs");
    return proveAhap(() => import("/core/files/ahap.js"));
  },
  validate: (r) => {
    assert.equal(r.exactText, true);
    assert.equal(r.noNativePlayback, true);
    assert.equal(r.noAssetAccess, true);
  },
});
