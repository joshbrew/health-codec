import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "TELEMED native channel recordings in module worker",
  resources: {
    "/telemed-channel-proof.mjs": fileURLToPath(
      new URL("../tests/telemed-channel-proof.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { proveTelemedChannel } = await import("/telemed-channel-proof.mjs");
    return {
      ...(await proveTelemedChannel(
        () => import("/core/files/telemed.js"),
        () => import("/core/api/index.js"),
      )),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.nativeMetadata, true);
    assert.equal(r.commonImagingAndProfile, true);
    assert.equal(r.vendorSdk, false);
  },
});
