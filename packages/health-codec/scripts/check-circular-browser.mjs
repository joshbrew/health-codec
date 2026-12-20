import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Circular canonical native-store profile in module worker",
  resources: {
    "/circular-proof.mjs": fileURLToPath(
      new URL("../tests/circular-proof.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { proveCircular } = await import("/circular-proof.mjs");
    return {
      ...(await proveCircular(
        () => import("/core/local/circular.js"),
        () => import("/core/api/index.js"),
      )),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.nativeHrvStatistic, true);
    assert.equal(r.explicitTypedSkin, true);
  },
});
