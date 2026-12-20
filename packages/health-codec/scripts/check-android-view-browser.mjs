import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "AndroidView host protocol fixture only",
  resources: {
    "/android-view-proof.mjs": new URL(
      "../tests/android-view-proof.mjs",
      import.meta.url,
    ),
    "/android-view-fixture.mjs": new URL(
      "../tests/android-view-fixture.mjs",
      import.meta.url,
    ),
  },
  proof: async function () {
    const { proveAndroidView } = await import("/android-view-proof.mjs");
    return proveAndroidView(
      () => import("/core/local/android-view-feedback.js"),
      () => import("/core/api/index.js"),
      () => import("/android-view-fixture.mjs"),
    );
  },
  validate: (r) => {
    assert.equal(r.fixtureOnly, true);
    assert.equal(r.nativeAndroidRuntime, false);
    assert.equal(r.noStopInvented, true);
  },
});
