import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Windows input haptics protocol fixture only",
  resources: Object.fromEntries(
    ["windows-input-fixture", "windows-input-proof"].map((n) => [
      "/" + n + ".mjs",
      new URL("../tests/" + n + ".mjs", import.meta.url),
    ]),
  ),
  proof: async function () {
    const { proveWindowsInput } = await import("/windows-input-proof.mjs");
    return proveWindowsInput(
      () => import("/core/local/windows-input-haptics.js"),
      () => import("/core/api/index.js"),
      () => import("/windows-input-fixture.mjs"),
    );
  },
  validate: (r) => {
    assert.equal(r.allFourOverloads, true);
    assert.equal(r.nativeBooleanFalsePreserved, true);
    assert.equal(r.windowsSdkRuntimeExecuted, false);
  },
});
