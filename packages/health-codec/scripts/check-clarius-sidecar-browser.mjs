import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Clarius native sidecars and IMU in module worker",
  resources: {
    "/clarius-sidecar-proof.mjs": fileURLToPath(
      new URL("../tests/clarius-sidecar-proof.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { proveClariusSidecars } = await import("/clarius-sidecar-proof.mjs");
    return {
      ...(await proveClariusSidecars(
        () => import("/core/files/clarius.js"),
        () => import("/core/api/index.js"),
      )),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.commonAxes, true);
    assert.equal(r.unresolvedUnitsExplicit, true);
    assert.equal(r.yamlBackend, false);
  },
});
