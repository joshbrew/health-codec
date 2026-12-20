import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "AndroidVibrator host protocol fixture only",
  resources: {
    "/android-vibrator-proof.mjs": new URL(
      "../tests/android-vibrator-proof.mjs",
      import.meta.url,
    ),
    "/android-vibrator-fixture.mjs": new URL(
      "../tests/android-vibrator-fixture.mjs",
      import.meta.url,
    ),
  },
  proof: async function () {
    const { proveAndroidVibrator } =
      await import("/android-vibrator-proof.mjs");
    return proveAndroidVibrator(
      () => import("/core/local/android-vibrator.js"),
      () => import("/core/api/index.js"),
      () => import("/android-vibrator-fixture.mjs"),
    );
  },
  validate: (r) => {
    assert.equal(r.fixtureOnly, true);
    assert.equal(r.nativeAndroidRuntime, false);
    assert.equal(r.cancelBeforeRelease, true);
  },
});
