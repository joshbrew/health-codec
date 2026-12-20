import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "RingConn shared-store handles in module worker",
  resources: {
    "/ringconn-proof.mjs": fileURLToPath(
      new URL("../tests/ringconn-proof.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { proveRingConn } = await import("/ringconn-proof.mjs");
    return {
      ...(await proveRingConn(
        () => import("/core/local/ringconn.js"),
        () => import("/core/api/index.js"),
      )),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.ownedTypedDeltas, true);
    assert.equal(r.scopedChanges, true);
  },
});
