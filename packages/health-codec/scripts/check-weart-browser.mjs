import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
const result = await runBrowserMediaProof({
  title: "WEART protocol module worker",
  resources: {
    "/flow.mjs": fileURLToPath(
      new URL("../tests/weart-proof.mjs", import.meta.url),
    ),
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/weart.mjs", import.meta.url),
    ),
  },
  proof: async function () {
    const { runProof } = await import("/flow.mjs");
    return runProof({ entry: "/core/local/weart.js", fixture: "/fixture.mjs" });
  },
  validate: (r) => {
    assert.equal(r.protocolWorkflow, true);
    assert.equal(r.jsonFamilies, 8);
    assert.equal(r.transportOpened, false);
  },
});
delete result.physicalNeon;
if (process.env.HEALTH_CODEC_WEART_BROWSER_EVIDENCE)
  await writeFile(
    process.env.HEALTH_CODEC_WEART_BROWSER_EVIDENCE,
    JSON.stringify(result, null, 2) + "\n",
  );
console.log(JSON.stringify(result));
