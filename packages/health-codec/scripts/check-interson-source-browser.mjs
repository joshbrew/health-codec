import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Interson owned source/common handles in module worker",
  resources: {
    "/interson-source-proof.mjs": fileURLToPath(
      new URL("../tests/interson-source-proof.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { proveIntersonSource } = await import("/interson-source-proof.mjs");
    return {
      ...(await proveIntersonSource(
        () => import("/core/local/interson.js"),
        () => import("/core/api/index.js"),
      )),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.ownedNativeDto, true);
    assert.equal(r.concreteSourceTools, true);
  },
});
