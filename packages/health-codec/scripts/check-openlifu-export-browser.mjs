import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Open-LIFU native exports in a module worker",
  resources: {
    "/openlifu-export-proof.mjs": fileURLToPath(
      new URL("../tests/openlifu-export-proof.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { proveOpenLifuExports } = await import("/openlifu-export-proof.mjs");
    return {
      ...(await proveOpenLifuExports(
        () => import("/core/files/openlifu.js"),
        () => import("/core/api/index.js"),
      )),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.losslessIntegersAndNonfinite, true);
    assert.equal(r.documentReleased, true);
    assert.equal(r.planningRuntimeImported, false);
  },
});
