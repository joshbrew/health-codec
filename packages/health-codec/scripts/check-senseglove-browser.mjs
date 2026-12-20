import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
const result = await runBrowserMediaProof({
  title: "SenseGlove typed optional native host",
  resources: {
    "/flow.mjs": fileURLToPath(
      new URL("../tests/senseglove-proof.mjs", import.meta.url),
    ),
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/senseglove.mjs", import.meta.url),
    ),
  },
  proof: async function () {
    const { runProof } = await import("/flow.mjs");
    return runProof({
      entry: "/core/local/senseglove.js",
      apiEntry: "/core/api/index.js",
      wireEntry: "/core/rpc/wire.js",
      fixture: "/fixture.mjs",
    });
  },
  validate: (r) => {
    assert.equal(r.commonWorkflow, true);
    assert.equal(r.streamBackpressure, true);
    assert.equal(r.nonfinitePreserved, true);
  },
});
delete result.physicalNeon;
if (process.env.HEALTH_CODEC_SENSEGLOVE_BROWSER_EVIDENCE)
  await writeFile(
    process.env.HEALTH_CODEC_SENSEGLOVE_BROWSER_EVIDENCE,
    JSON.stringify(result, null, 2) + "\n",
  );
console.log(JSON.stringify(result));
