import assert from "node:assert/strict";
import { readFile, writeFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
if (process.argv.includes("--bundles")) {
  const bundle = await build({
    entryPoints: [
      fileURLToPath(new URL("../dist/local/bhaptics.js", import.meta.url)),
    ],
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    write: false,
    metafile: true,
  });
  const inputs = Object.keys(bundle.metafile.inputs);
  assert.ok(
    !inputs.some((p) =>
      /node_modules|\.wasm$|\/integrations\/(?!bhaptics)/.test(p),
    ),
  );
  assert.ok(inputs.some((p) => p.endsWith("/haptics-owner.js")));
  assert.equal(
    Object.keys(
      JSON.parse(await readFile(new URL("package.json", core), "utf8")),
    ).includes("dependencies"),
    false,
  );
  const result = {
    bytes: bundle.outputFiles[0].contents.byteLength,
    inputs: inputs.length,
    runtimeDependencies: 0,
    optionalBackendImported: false,
  };
  if (process.env.HEALTH_CODEC_BHAPTICS_BUNDLE_EVIDENCE)
    await writeFile(
      process.env.HEALTH_CODEC_BHAPTICS_BUNDLE_EVIDENCE,
      JSON.stringify(result, null, 2) + "\n",
    );
  console.log(JSON.stringify(result));
} else {
  const a = await read("packages/health-codec/evidence/audits/bhaptics-audit.json");
  assert.equal(a.status, "source-implemented");
  assert.equal(a.validation.focusedTests, 30);
  assert.equal(a.validation.vendorDeclarationCompatibility, true);
  assert.equal(a.validation.commonFactoryBindings, 322);
  assert.equal(a.validation.browser.commonWorkflow, true);
  assert.equal(a.validation.installed.strictInstalledDeclarations, true);
  assert.equal(a.validation.installed.optionalBackendsInstalled, false);
  assert.equal(a.vendorRuntimeExecuted, false);
  assert.equal(a.physicalOutput, false);
  for (const [path, h] of Object.entries(a.runtimeContractHashes))
    assert.equal(
      createHash("sha256")
        .update(await readFile(new URL(path, root)))
        .digest("hex"),
      h,
      path,
    );
  for (const path of a.implementationRefs) await stat(new URL(path, root));
  const b = await read("docs/health-codec-integration-backlog.json"),
    target = b.priority_plan.priorities
      .find((p) => p.number === 10)
      .targets.find((t) => t.id === "wearable-actuator-haptics");
  assert.ok(
    ["in_progress", "implemented", "partial_gated"].includes(target.status),
  );
  assert.equal(
    target.increments[0].substeps.find((s) => s.id === "bhaptics").status,
    "implemented",
  );
  assert.equal(
    target.increments[1].substeps.find((s) => s.id === "bhaptics").status,
    "implemented",
  );
  for (const name of [
    "health-codec-integration-backlog",
    "device-coverage-inventory",
    "device-api-progress",
    "health-codec-typed-unified-progress",
  ])
    assert.deepEqual(
      (await read("docs/" + name + ".json")).wearable_haptics_work.bhaptics,
      a,
    );
  console.log(
    JSON.stringify({
      priority: 10,
      target: "wearable-actuator-haptics",
      candidate: "bhaptics",
      status: a.status,
      focusedTests: a.validation.focusedTests,
      nativeExports: 33,
      physicalOutput: false,
    }),
  );
}
