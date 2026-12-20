import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Android actuator MessageChannel fixtures only",
  resources: Object.fromEntries(
    [
      "android-actuator-port-proof",
      "android-actuator-port-fixture",
      "android-envelope-fixture",
      "android-manager-fixture",
      "android-vibrator-fixture",
    ].map((n) => [
      "/" + n + ".mjs",
      new URL("../tests/" + n + ".mjs", import.meta.url),
    ]),
  ),
  proof: async function () {
    const { proveAndroidActuatorPort } =
      await import("/android-actuator-port-proof.mjs");
    return proveAndroidActuatorPort(
      () => import("/core/local/android-actuator-transport.js"),
      () => import("/core/local/android-vibrator.js"),
      () => import("/core/local/android-vibrator-manager.js"),
      () => import("/android-actuator-port-fixture.mjs"),
      () => import("/android-envelope-fixture.mjs"),
      MessageChannel,
    );
  },
  validate: (r) => {
    assert.equal(r.bothActuatorProtocols, true);
    assert.equal(r.nativeAndroidRuntime, false);
    assert.equal(r.largeWaveform, true);
  },
});
