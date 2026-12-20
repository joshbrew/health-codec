import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "TELEMED variable RF/IQ records in module worker",
  resources: {
    "/telemed-rf-proof.mjs": fileURLToPath(
      new URL("../tests/telemed-rf-proof.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { proveTelemedRf } = await import("/telemed-rf-proof.mjs");
    return {
      ...(await proveTelemedRf(
        () => import("/core/files/telemed.js"),
        () => import("/core/api/index.js"),
      )),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.planarIq, true);
    assert.equal(r.unsignedClocks, true);
    assert.equal(r.changingLayout, true);
  },
});
