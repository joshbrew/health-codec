import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Clarius native raw playback in module worker",
  resources: Object.fromEntries(
    ["clarius-proof.mjs", "clarius-fixture.mjs"].map((n) => [
      "/" + n,
      fileURLToPath(new URL("../tests/" + n, import.meta.url)),
    ]),
  ),
  proof: async () => {
    const { proveClarius } = await import("/clarius-proof.mjs");
    return {
      ...(await proveClarius(
        () => import("/core/files/clarius.js"),
        () => import("/core/api/index.js"),
      )),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.nativeRawFrames, true);
    assert.equal(r.commonImaging, true);
    assert.equal(r.hardwareSdkImported, false);
  },
});
