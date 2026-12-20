import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Windows frame/bootstrap protocol fixtures only",
  resources: Object.fromEntries(
    [
      "windows-frame-proof",
      "windows-frame-fixture",
      "windows-input-fixture",
    ].map((n) => [
      "/" + n + ".mjs",
      new URL("../tests/" + n + ".mjs", import.meta.url),
    ]),
  ),
  proof: async function () {
    const { proveWindowsFrame } = await import("/windows-frame-proof.mjs");
    return proveWindowsFrame(
      () => import("/core/local/windows-input-haptics.js"),
      () => import("/windows-frame-fixture.mjs"),
      MessageChannel,
    );
  },
  validate: (r) => {
    assert.equal(r.realMessageChannel, true);
    assert.equal(r.webViewBootstrap, true);
    assert.equal(r.windowsSdkRuntimeExecuted, false);
  },
});
