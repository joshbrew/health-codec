import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Samsung selected phone-store source in module worker",
  resources: {
    "/samsung-history-proof.mjs": fileURLToPath(
      new URL("../tests/samsung-history-proof.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { proveSamsungHistory } = await import("/samsung-history-proof.mjs");
    return {
      ...(await proveSamsungHistory(
        () => import("/core/local/samsung.js"),
        () => import("/core/api/index.js"),
      )),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.bmrRemainsWatts, true);
    assert.equal(r.pairedPressure, true);
  },
});
