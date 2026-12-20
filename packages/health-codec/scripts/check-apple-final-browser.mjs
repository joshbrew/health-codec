import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
const names = [
  "apple-haptics",
  "apple-uikit",
  "apple-watchkit",
  "apple-appkit",
  "apple-gamecontroller",
];
await runBrowserMediaProof({
  title: "Apple five-route JS contract only",
  resources: Object.fromEntries([
    [
      "/apple-final-proof.mjs",
      new URL("../tests/apple-final-proof.mjs", import.meta.url),
    ],
    ...names.map((n) => [
      "/" + n + "-fixture.mjs",
      new URL("../tests/" + n + "-fixture.mjs", import.meta.url),
    ]),
  ]),
  proof: async function () {
    const { proveAppleFinal } = await import("/apple-final-proof.mjs");
    return proveAppleFinal(
      (n) => import("/core/local/" + n + ".js"),
      (n) => import("/" + n + "-fixture.mjs"),
    );
  },
  validate: (r) => {
    assert.equal(r.fixtureOnly, true);
    assert.equal(r.nativeApple, false);
    assert.equal(r.routes.length, 5);
    assert.equal(r.asyncCallbackErrorsIsolated, true);
  },
});
