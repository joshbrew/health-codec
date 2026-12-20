import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "WatchKit host protocol fixture only",
  resources: {
    "/uikit-proof.mjs": new URL(
      "../tests/apple-watchkit-proof.mjs",
      import.meta.url,
    ),
    "/uikit-fixture.mjs": new URL(
      "../tests/apple-watchkit-fixture.mjs",
      import.meta.url,
    ),
  },
  proof: async function () {
    const { proveWatchKit } = await import("/uikit-proof.mjs");
    return proveWatchKit(
      () => import("/core/local/apple-watchkit.js"),
      () => import("/core/api/index.js"),
      () => import("/uikit-fixture.mjs"),
    );
  },
  validate: (r) => {
    assert.equal(r.fixtureOnly, true);
    assert.equal(r.nativeWatchKit, false);
    assert.equal(r.stopCueNotCancellation, true);
  },
});
