import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Android port JS protocol fixture",
  resources: Object.fromEntries(
    [
      "android-view-port-proof",
      "android-view-port-fixture",
      "android-view-fixture",
    ].map((n) => [
      "/" + n + ".mjs",
      new URL("../tests/" + n + ".mjs", import.meta.url),
    ]),
  ),
  proof: async function () {
    const { proveAndroidViewPort } =
      await import("/android-view-port-proof.mjs");
    return proveAndroidViewPort(
      () => import("/core/local/android-view-feedback.js"),
      () => import("/android-view-fixture.mjs"),
      () => import("/android-view-port-fixture.mjs"),
      MessageChannel,
    );
  },
  validate: (r) => {
    assert.equal(r.realMessageChannel, true);
    assert.equal(r.nativeAndroidRuntime, false);
    assert.equal(r.nativeClosureAbortsOwner, true);
  },
});
