import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Android manager and direct actuator protocol fixtures only",
  resources: {
    "/android-manager-proof.mjs": new URL(
      "../tests/android-manager-proof.mjs",
      import.meta.url,
    ),
    "/android-manager-fixture.mjs": new URL(
      "../tests/android-manager-fixture.mjs",
      import.meta.url,
    ),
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
    const { proveAndroidManager } = await import("/android-manager-proof.mjs"),
      { proveAndroidVibrator } = await import("/android-vibrator-proof.mjs");
    const direct = () => import("/core/local/android-vibrator.js"),
      api = () => import("/core/api/index.js");
    return {
      ...(await proveAndroidManager(
        () => import("/core/local/android-vibrator-manager.js"),
        api,
        () => import("/android-manager-fixture.mjs"),
        direct,
      )),
      directVibrator: await proveAndroidVibrator(
        direct,
        api,
        () => import("/android-vibrator-fixture.mjs"),
      ),
    };
  },
  validate: (r) => {
    assert.equal(r.fixtureOnly, true);
    assert.equal(r.nativeAndroidRuntime, false);
    assert.equal(r.canonicalActuatorError, true);
    assert.equal(r.directVibrator.cancelBeforeRelease, true);
  },
});
