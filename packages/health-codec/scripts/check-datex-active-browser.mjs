import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Datex active session in browser module worker",
  resources: {
    "/active-proof.mjs": fileURLToPath(
      new URL("../tests/datex-active-browser-proof.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { proveActiveDatex } = await import("/active-proof.mjs");
    return {
      ...(await proveActiveDatex(
        (p) => import("/core/" + p + (p === "api" ? "/index.js" : ".js")),
      )),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.activeStartupAndStop, true);
    assert.equal(r.cleanClose, true);
    assert.equal(r.actualModuleWorker, true);
  },
});
