import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Core Haptics host protocol fixture only",
  resources: {
    "/apple-proof.mjs": new URL(
      "../tests/apple-haptics-proof.mjs",
      import.meta.url,
    ),
    "/apple-fixture.mjs": new URL(
      "../tests/apple-haptics-fixture.mjs",
      import.meta.url,
    ),
  },
  proof: async function () {
    const { proveAppleHaptics } = await import("/apple-proof.mjs");
    return proveAppleHaptics(
      () => import("/core/local/apple-haptics.js"),
      () => import("/core/api/index.js"),
      () => import("/apple-fixture.mjs"),
    );
  },
  validate: (r) => {
    assert.equal(r.fixtureOnly, true);
    assert.equal(r.nativeApple, false);
    assert.equal(r.commonCommands, true);
  },
});
