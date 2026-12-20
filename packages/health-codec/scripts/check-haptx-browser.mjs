import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
const result = await runBrowserMediaProof({
  title: "HaptX research ROS2 records module worker",
  resources: {
    "/flow.mjs": fileURLToPath(
      new URL("../tests/haptx-proof.mjs", import.meta.url),
    ),
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/haptx.mjs", import.meta.url),
    ),
    "/device-flow.mjs": fileURLToPath(
      new URL("../tests/haptx-device-proof.mjs", import.meta.url),
    ),
    "/fixtures/haptx-device.mjs": fileURLToPath(
      new URL("../tests/fixtures/haptx-device.mjs", import.meta.url),
    ),
    "/fixtures/haptx.mjs": fileURLToPath(
      new URL("../tests/fixtures/haptx.mjs", import.meta.url),
    ),
  },
  proof: async function () {
    const { runProof } = await import("/flow.mjs");
    const { runDeviceProof } = await import("/device-flow.mjs");
    return {
      ...(await runProof({
        entry: "/core/local/haptx.js",
        fixture: "/fixture.mjs",
      })),
      ...(await runDeviceProof({
        entry: "/core/local/haptx.js",
        apiEntry: "/core/api/index.js",
        fixture: "/fixtures/haptx-device.mjs",
      })),
      moduleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.recordShapes, 14);
    assert.equal(r.rawRetained, true);
    assert.equal(r.transportOpened, false);
    assert.equal(r.commonPassiveDevice, true);
    assert.equal(r.cleanUnsubscribe, true);
  },
});
delete result.physicalNeon;
if (process.env.HEALTH_CODEC_HAPTX_BROWSER_EVIDENCE)
  await writeFile(
    process.env.HEALTH_CODEC_HAPTX_BROWSER_EVIDENCE,
    JSON.stringify(result, null, 2) + "\n",
  );
console.log(JSON.stringify(result));
