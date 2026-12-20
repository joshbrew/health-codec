import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Clarius Cast callback adapter in module worker",
  resources: {
    "/clarius-cast-proof.mjs": fileURLToPath(
      new URL("../tests/clarius-cast-proof.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { proveClariusCast } = await import("/clarius-cast-proof.mjs");
    return {
      ...(await proveClariusCast(
        () => import("/core/local/clarius.js"),
        () => import("/core/api/index.js"),
      )),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.callbackSnapshot, true);
    assert.equal(r.nativeBigintAndNaN, true);
    assert.equal(r.hardwareSdkImported, false);
  },
});
