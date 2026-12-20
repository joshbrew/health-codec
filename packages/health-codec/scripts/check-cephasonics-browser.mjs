import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Cephasonics observed CHCAP12 decoder in module worker",
  resources: {
    "/cephasonics-proof.mjs": fileURLToPath(
      new URL("../tests/cephasonics-proof.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { proveCephasonics } = await import("/cephasonics-proof.mjs");
    return {
      ...(await proveCephasonics(() => import("/core/local/cephasonics.js"))),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.channelPermutation, true);
    assert.equal(r.rawOwned, true);
    assert.equal(r.nativeSdk, false);
  },
});
