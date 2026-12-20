import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Open-LIFU native packet and telemetry in browser worker",
  resources: {
    "/openlifu-proof.mjs": fileURLToPath(
      new URL("../tests/openlifu-proof.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { proveOpenLifu } = await import("/openlifu-proof.mjs");
    return {
      ...(await proveOpenLifu(() => import("/core/local/openlifu.js"))),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.unroundedFloat, true);
    assert.equal(r.closedScratchCapacityBytes, 0);
    assert.equal(r.deviceOpened, false);
  },
});
