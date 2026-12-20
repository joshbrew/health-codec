import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "GameController host protocol fixture only",
  resources: {
    "/gamecontroller-proof.mjs": new URL(
      "../tests/apple-gamecontroller-proof.mjs",
      import.meta.url,
    ),
    "/gamecontroller-fixture.mjs": new URL(
      "../tests/apple-gamecontroller-fixture.mjs",
      import.meta.url,
    ),
  },
  proof: async function () {
    const { proveGameController } = await import("/gamecontroller-proof.mjs");
    return proveGameController(
      () => import("/core/local/apple-gamecontroller.js"),
      () => import("/core/api/index.js"),
      () => import("/gamecontroller-fixture.mjs"),
    );
  },
  validate: (r) => {
    assert.equal(r.fixtureOnly, true);
    assert.equal(r.nativeGameController, false);
    assert.equal(r.exactLocalityIds, true);
  },
});
