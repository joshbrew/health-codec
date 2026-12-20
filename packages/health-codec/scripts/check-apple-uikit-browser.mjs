import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "UIKit host protocol fixture only",
  resources: {
    "/uikit-proof.mjs": new URL(
      "../tests/apple-uikit-proof.mjs",
      import.meta.url,
    ),
    "/uikit-fixture.mjs": new URL(
      "../tests/apple-uikit-fixture.mjs",
      import.meta.url,
    ),
  },
  proof: async function () {
    const { proveUIKit } = await import("/uikit-proof.mjs");
    return proveUIKit(
      () => import("/core/local/apple-uikit.js"),
      () => import("/core/api/index.js"),
      () => import("/uikit-fixture.mjs"),
    );
  },
  validate: (r) => {
    assert.equal(r.fixtureOnly, true);
    assert.equal(r.nativeUIKit, false);
    assert.equal(r.noStopInvented, true);
  },
});
