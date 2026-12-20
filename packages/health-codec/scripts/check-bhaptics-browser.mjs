import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
const result = await runBrowserMediaProof({
  title: "bHaptics optional injected namespace",
  resources: {
    "/flow.mjs": fileURLToPath(
      new URL("../tests/bhaptics-proof.mjs", import.meta.url),
    ),
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/bhaptics.mjs", import.meta.url),
    ),
  },
  proof: async function () {
    const { runProof } = await import("/flow.mjs");
    return runProof({
      entry: "/core/local/bhaptics.js",
      apiEntry: "/core/api/index.js",
      fixture: "/fixture.mjs",
    });
  },
  validate: (r) => {
    assert.equal(r.commonWorkflow, true);
    assert.equal(r.confirmedSdkCleanup, true);
    assert.equal(r.vendorRuntimeExecuted, false);
  },
});
delete result.physicalNeon;
if (process.env.HEALTH_CODEC_BHAPTICS_BROWSER_EVIDENCE)
  await writeFile(
    process.env.HEALTH_CODEC_BHAPTICS_BROWSER_EVIDENCE,
    JSON.stringify(result, null, 2) + "\n",
  );
console.log(JSON.stringify(result));
