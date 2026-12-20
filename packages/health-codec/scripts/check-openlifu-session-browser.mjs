import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Open-LIFU native and common serial workflow in module worker",
  resources: Object.fromEntries(
    ["openlifu-session-proof.mjs", "openlifu-session-fixture.mjs"].map((n) => [
      "/" + n,
      fileURLToPath(new URL("../tests/" + n, import.meta.url)),
    ]),
  ),
  proof: async () => {
    const { proveOpenLifuSession } =
      await import("/openlifu-session-proof.mjs");
    return {
      ...(await proveOpenLifuSession(
        () => import("/core/local/openlifu.js"),
        () => import("/core/api/index.js"),
      )),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.demandDrivenNativeQueries, true);
    assert.equal(r.cleanClose, true);
    assert.equal(r.deviceOpened, false);
  },
});
