import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "AppKit host protocol fixture only",
  resources: {
    "/uikit-proof.mjs": new URL(
      "../tests/apple-appkit-proof.mjs",
      import.meta.url,
    ),
    "/uikit-fixture.mjs": new URL(
      "../tests/apple-appkit-fixture.mjs",
      import.meta.url,
    ),
  },
  proof: async function () {
    const { proveAppKit } = await import("/uikit-proof.mjs");
    return proveAppKit(
      () => import("/core/local/apple-appkit.js"),
      () => import("/core/api/index.js"),
      () => import("/uikit-fixture.mjs"),
    );
  },
  validate: (r) => {
    assert.equal(r.fixtureOnly, true);
    assert.equal(r.nativeAppKit, false);
    assert.equal(r.noStopInvented, true);
  },
});
