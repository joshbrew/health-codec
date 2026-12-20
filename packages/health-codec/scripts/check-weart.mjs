import assert from "node:assert/strict";
import { readFile, writeFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { build } from "esbuild";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
if (process.argv.includes("--tests")) {
  const r = spawnSync(
    process.execPath,
    ["--test", "--test-reporter=tap", "tests/weart.test.mjs"],
    { cwd: core, encoding: "utf8", windowsHide: true, timeout: 30000 },
  );
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const result = {
    focusedTests: Number(r.stdout.match(/# tests (\d+)/)[1]),
    passed: true,
  };
  if (process.env.HEALTH_CODEC_WEART_TEST_EVIDENCE)
    await writeFile(
      process.env.HEALTH_CODEC_WEART_TEST_EVIDENCE,
      JSON.stringify(result, null, 2) + "\n",
    );
  console.log(JSON.stringify(result));
} else if (process.argv.includes("--bundles")) {
  const b = await build({
      entryPoints: [fileURLToPath(new URL("dist/local/weart.js", core))],
      bundle: true,
      format: "esm",
      platform: "browser",
      target: "es2022",
      write: false,
      metafile: true,
    }),
    inputs = Object.keys(b.metafile.inputs);
  assert.ok(
    !inputs.some((p) =>
      /node_modules|haptics-owner|haptics-cue-session|\/api\/|\/integrations\/(?!weart)/.test(
        p,
      ),
    ),
  );
  const result = {
    bytes: b.outputFiles[0].contents.byteLength,
    inputs: inputs.length,
    runtimeDependencies: 0,
    transportImported: false,
    deviceOwnerImported: false,
  };
  if (process.env.HEALTH_CODEC_WEART_BUNDLE_EVIDENCE)
    await writeFile(
      process.env.HEALTH_CODEC_WEART_BUNDLE_EVIDENCE,
      JSON.stringify(result, null, 2) + "\n",
    );
  console.log(JSON.stringify(result));
} else {
  const a = await read("packages/health-codec/evidence/audits/weart-protocol-audit.json");
  assert.equal(a.status, "source-implemented");
  assert.equal(a.completedSteps, 4);
  assert.equal(a.activeStep, null);
  assert.equal(a.commonReadsComplete, true);
  assert.equal(a.controlsImplemented, true);
  assert.equal(a.deviceBaselineComplete, true);
  assert.equal(a.validation.tests.focusedTests, 37);
  assert.equal(a.validation.reference.commandVectors, 81);
  assert.equal(a.validation.reference.trackingVectors, 2);
  assert.equal(a.validation.reference.vendorNetworkExecuted, false);
  assert.equal(a.validation.browser.protocolWorkflow, true);
  assert.equal(a.validation.installed.strictInstalledDeclarations, true);
  assert.equal(a.validation.installed.optionalBackendsInstalled, false);
  assert.equal(a.wireFamilies, 28);
  assert.equal(a.physicalOutput, false);
  assert.equal(a.liveEndpointOpened, false);
  assert.equal(a.validation.transport.tests.focusedTests, 23);
  assert.equal(a.validation.transport.installed.proof.workerTcpWorkflow, true);
  assert.equal(a.validation.commonReads.tests.focusedTests, 29);
  assert.equal(a.validation.commonReads.installed.proof.selectedCommonWorkflow, true);
  assert.equal(a.validation.commonFactoryBindings, 324);
  assert.equal(a.validation.controls.tests.focusedTests, 20);
  assert.equal(a.validation.controls.installed.proof.controlledCommonWorkflow, true);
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
  assert.equal(
    target.increments[0].substeps.find((s) => s.id === "weart").status,
    "implemented",
  );
  assert.equal(
    target.increments[1].substeps.find((s) => s.id === "weart").substeps[0]
      .status,
    "implemented",
  );
  assert.equal(
    target.increments[1].substeps.find((s) => s.id === "weart").substeps[1].status,
    "implemented",
  );
  for (const name of [
    "health-codec-integration-backlog",
    "device-coverage-inventory",
    "device-api-progress",
    "health-codec-typed-unified-progress",
  ])
    assert.deepEqual(
      (await read("docs/" + name + ".json")).wearable_haptics_work.weart,
      a,
    );
  console.log(
    JSON.stringify({
      priority: 10,
      candidate: "weart",
      stage: "4/4-source-complete",
      status: a.status,
      wireFamilies: 28,
      deviceBaselineComplete: true,
      physicalOutput: false,
    }),
  );
}
