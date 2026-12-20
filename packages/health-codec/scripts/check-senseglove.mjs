import assert from "node:assert/strict";
import { readFile, writeFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { build } from "esbuild";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
if (process.argv.includes("--bundles")) {
  const b = await build({
    entryPoints: [fileURLToPath(new URL("dist/local/senseglove.js", core))],
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    write: false,
    metafile: true,
  });
  const inputs = Object.keys(b.metafile.inputs);
  assert.ok(
    !inputs.some((p) =>
      /node_modules|health-codec-senseglove|\.wasm$|\/integrations\/(?!senseglove)/.test(
        p,
      ),
    ),
  );
  assert.ok(inputs.some((p) => p.endsWith("haptics-owner.js")));
  const result = {
    bytes: b.outputFiles[0].contents.byteLength,
    inputs: inputs.length,
    runtimeDependencies: 0,
    optionalBackendImported: false,
  };
  if (process.env.HEALTH_CODEC_SENSEGLOVE_BUNDLE_EVIDENCE)
    await writeFile(
      process.env.HEALTH_CODEC_SENSEGLOVE_BUNDLE_EVIDENCE,
      JSON.stringify(result, null, 2) + "\n",
    );
  console.log(JSON.stringify(result));
} else if (process.argv.includes("--source-package")) {
  const cwd = fileURLToPath(new URL("packages/health-codec-senseglove/", root)),
    npm = process.platform === "win32" ? "cmd.exe" : "npm",
    args =
      process.platform === "win32"
        ? ["/d", "/s", "/c", "npm pack --dry-run --ignore-scripts --json"]
        : ["pack", "--dry-run", "--ignore-scripts", "--json"];
  const [p] = JSON.parse(
    execFileSync(npm, args, { cwd, encoding: "utf8", windowsHide: true }),
  );
  const expected = [
    "package.json",
    "README.md",
    "NOTICE",
    "CMakeLists.txt",
    "source.json",
    "include/health_codec_senseglove/service.hpp",
    "include/health_codec_senseglove/sgcore_backend.hpp",
    "src/service.cpp",
    "src/sgcore_backend.cpp",
    "tests/service_test.cpp",
  ];
  assert.deepEqual(p.files.map((f) => f.path).sort(), expected.sort());
  const result = {
    sourceOnly: true,
    files: p.files.length,
    vendorSdkIncluded: false,
    nativeBinaryIncluded: false,
    published: false,
  };
  if (process.env.HEALTH_CODEC_SENSEGLOVE_SOURCE_PACKAGE_EVIDENCE)
    await writeFile(
      process.env.HEALTH_CODEC_SENSEGLOVE_SOURCE_PACKAGE_EVIDENCE,
      JSON.stringify(result, null, 2) + "\n",
    );
  console.log(JSON.stringify(result));
} else {
  const a = await read("packages/health-codec/evidence/audits/senseglove-audit.json");
  assert.equal(a.status, "source-implemented");
  assert.equal(a.validation.tests.newFocusedTests, 33);
  assert.equal(a.validation.tests.totalPassed, 97);
  assert.equal(a.validation.native.nativeOwnerChecks, 113);
  assert.equal(a.validation.native.pinnedSdkHeaderCompilation, true);
  assert.equal(a.validation.native.sdkRuntimeExecuted, false);
  assert.equal(a.validation.browser.losslessWire, true);
  assert.equal(a.validation.installed.strictInstalledDeclarations, true);
  assert.equal(a.validation.installed.optionalBackendsInstalled, false);
  assert.equal(a.validation.commonFactoryBindings, 323);
  assert.equal(a.validation.sourcePackage.sourceOnly, true);
  assert.equal(a.physicalOutput, false);
  for (const [p, h] of Object.entries(a.runtimeContractHashes))
    assert.equal(
      createHash("sha256")
        .update(await readFile(new URL(p, root)))
        .digest("hex"),
      h,
      p,
    );
  for (const p of a.implementationRefs) await stat(new URL(p, root));
  const b = await read("docs/health-codec-integration-backlog.json"),
    target = b.priority_plan.priorities
      .find((p) => p.number === 10)
      .targets.find((t) => t.id === "wearable-actuator-haptics");
  for (const increment of target.increments.slice(0, 2))
    assert.equal(
      increment.substeps.find((s) => s.id === "senseglove").status,
      "implemented",
    );
  for (const name of [
    "health-codec-integration-backlog",
    "device-coverage-inventory",
    "device-api-progress",
    "health-codec-typed-unified-progress",
  ])
    assert.deepEqual(
      (await read("docs/" + name + ".json")).wearable_haptics_work.senseglove,
      a,
    );
  console.log(
    JSON.stringify({
      priority: 10,
      target: "wearable-actuator-haptics",
      candidate: "senseglove",
      status: a.status,
      models: 3,
      newTests: 33,
      nativeOwnerChecks: 113,
      physicalOutput: false,
    }),
  );
}
