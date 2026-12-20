import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Android envelope and timeline protocol fixtures only",
  resources: {
    "/android-envelope-proof.mjs": new URL(
      "../tests/android-envelope-proof.mjs",
      import.meta.url,
    ),
    "/android-envelope-fixture.mjs": new URL(
      "../tests/android-envelope-fixture.mjs",
      import.meta.url,
    ),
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
    const { proveAndroidEnvelope } =
        await import("/android-envelope-proof.mjs"),
      { proveAndroidManager } = await import("/android-manager-proof.mjs"),
      { proveAndroidVibrator } = await import("/android-vibrator-proof.mjs");
    const direct = () => import("/core/local/android-vibrator.js"),
      manager = () => import("/core/local/android-vibrator-manager.js"),
      api = () => import("/core/api/index.js");
    return {
      ...(await proveAndroidEnvelope(
        direct,
        manager,
        api,
        () => import("/android-envelope-fixture.mjs"),
      )),
      manager: await proveAndroidManager(
        manager,
        api,
        () => import("/android-manager-fixture.mjs"),
        direct,
      ),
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
    assert.equal(r.sharedCanonicalError, true);
    assert.equal(r.allTimelineBuilderMethods, true);
    assert.equal(r.manager.canonicalActuatorError, true);
    assert.equal(r.directVibrator.cancelBeforeRelease, true);
  },
});
