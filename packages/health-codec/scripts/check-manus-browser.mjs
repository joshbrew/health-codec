import assert from "node:assert/strict";
import { writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
const fixtureFile = fileURLToPath(
  new URL("../../../.temp/manus-browser/commands-fixture.mjs", import.meta.url),
);
await mkdir(new URL("../../../.temp/manus-browser/", import.meta.url), {
  recursive: true,
});
await build({
  entryPoints: [
    fileURLToPath(
      new URL("../tests/fixtures/manus-commands.mjs", import.meta.url),
    ),
  ],
  bundle: true,
  format: "esm",
  platform: "browser",
  outfile: fixtureFile,
  plugins: [
    {
      name: "selected-manus",
      setup(b) {
        b.onResolve({ filter: /^health-codec\/local\/manus$/ }, () => ({
          path: "/core/local/manus.js",
          external: true,
        }));
      },
    },
  ],
});
const result = await runBrowserMediaProof({
  title: "MANUS common data and commands module worker",
  resources: {
    "/flow.mjs": fileURLToPath(
      new URL("../tests/manus-proof.mjs", import.meta.url),
    ),
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/manus.mjs", import.meta.url),
    ),
    "/device-flow.mjs": fileURLToPath(
      new URL("../tests/manus-device-proof.mjs", import.meta.url),
    ),
    "/commands-flow.mjs": fileURLToPath(
      new URL("../tests/manus-commands-proof.mjs", import.meta.url),
    ),
    "/device-fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/manus-device.mjs", import.meta.url),
    ),
    "/manus.mjs": fileURLToPath(
      new URL("../tests/fixtures/manus.mjs", import.meta.url),
    ),
    "/commands-fixture.mjs": fixtureFile,
  },
  proof: async function () {
    const { runProof } = await import("/flow.mjs"),
      { runDeviceProof } = await import("/device-flow.mjs"),
      { runCommandsProof } = await import("/commands-flow.mjs");
    return {
      ...(await runProof({
        entry: "/core/local/manus.js",
        fixture: "/fixture.mjs",
      })),
      ...(await runDeviceProof({
        entry: "/core/local/manus.js",
        apiEntry: "/core/api/index.js",
        fixture: "/device-fixture.mjs",
      })),
      ...(await runCommandsProof({
        entry: "/core/local/manus.js",
        apiEntry: "/core/api/index.js",
        fixture: "/commands-fixture.mjs",
      })),
      moduleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.namedDataWorkflow, true);
    assert.equal(r.exactUint64, true);
    assert.equal(r.transportOpened, false);
    assert.equal(r.commonDataWorkflow, true);
    assert.equal(r.commonCommandsWorkflow, true);
    assert.equal(r.moduleWorker, true);
  },
});
delete result.physicalNeon;
if (process.env.HEALTH_CODEC_MANUS_BROWSER_EVIDENCE)
  await writeFile(
    process.env.HEALTH_CODEC_MANUS_BROWSER_EVIDENCE,
    JSON.stringify(result, null, 2) + "\n",
  );
console.log(JSON.stringify(result));
