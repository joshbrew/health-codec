import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Interson exact RF callback snapshots",
  resources: {
    "/interson-rf-proof.mjs": fileURLToPath(
      new URL("../tests/interson-rf-proof.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { proveIntersonRf } = await import("/interson-rf-proof.mjs");
    return {
      ...(await proveIntersonRf(() => import("/core/local/interson.js"))),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.fullWords, true);
    assert.equal(r.nativeConnection, false);
  },
});
