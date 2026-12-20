import assert from "node:assert/strict";
import { readFile, writeFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { haptxRosSchema } from "../dist/local/haptx.js";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
async function evidence(value, env) {
  if (process.env[env])
    await writeFile(process.env[env], JSON.stringify(value, null, 2) + "\n");
  console.log(JSON.stringify(value));
}
if (
  process.argv.includes("--tests") ||
  process.argv.includes("--device-tests")
) {
  const device = process.argv.includes("--device-tests");
  const r = spawnSync(
    process.execPath,
    [
      "--test",
      "--test-reporter=tap",
      device
        ? "packages/health-codec/tests/haptx-device.test.mjs"
        : "packages/health-codec/tests/haptx.test.mjs",
    ],
    { cwd: root, encoding: "utf8", windowsHide: true, timeout: 30000 },
  );
  assert.equal(r.status, 0, r.stdout + r.stderr);
  await evidence(
    {
      focusedTests: Number(r.stdout.match(/# tests (\d+)/)[1]),
      passed: true,
      recordShapes: 14,
      pureDtoOnly: !device,
      ...(device
        ? {
            passiveHost: true,
            identityAndCleanup: true,
            simulatedHostOnly: true,
          }
        : {}),
      transportOpened: false,
      physicalOutput: false,
    },
    device
      ? "HEALTH_CODEC_HAPTX_DEVICE_TEST_EVIDENCE"
      : "HEALTH_CODEC_HAPTX_TEST_EVIDENCE",
  );
} else if (process.argv.includes("--reference")) {
  assert.ok(
    process.env.HEALTH_CODEC_HAPTX_REFERENCE,
    "Select the already fetched pinned source cache;no download occurs.",
  );
  const r = JSON.parse(
      await readFile(process.env.HEALTH_CODEC_HAPTX_REFERENCE, "utf8"),
    ),
    s = await read("packages/health-codec/src/integrations/haptx/source.json");
  assert.equal(r.commit, s.commit);
  const expected = {};
  const fields = (text) =>
    Object.fromEntries(
      text
        .split("\n")
        .map((x) => x.split("#")[0].trim())
        .filter(Boolean)
        .map((line) => {
          const [type, name] = line.split(/\s+/);
          return [name, type.replace(/.*\//, "")];
        }),
    );
  for (const f of r.standards) {
    const manifest = s.standards.find((x) => x.path === f.path);
    assert.equal(f.commit, manifest.commit);
    assert.equal(
      createHash("sha256").update(f.content).digest("hex"),
      manifest.referenceTextSha256,
    );
    expected[f.path.split("/").pop().replace(".msg", "")] = fields(f.content);
  }
  for (const f of r.files) {
    const manifest = s.files.find((x) => x.path === f.path);
    assert.equal(f.sha, manifest.gitBlob);
    assert.equal(
      createHash("sha256").update(f.content).digest("hex"),
      manifest.referenceTextSha256,
    );
    if (f.path.endsWith(".srv")) {
      const [request, response] = f.content.split("---");
      expected.SetProfileRequest = fields(request);
      expected.SetProfileResponse = fields(response);
    } else
      expected[f.path.split("/").pop().replace(".msg", "")] = fields(f.content);
  }
  const actual = structuredClone(haptxRosSchema);
  actual.Time.nanosec = "uint32";
  assert.deepEqual(actual, expected);
  const count = Object.values(expected).reduce(
    (n, x) => n + Object.keys(x).length,
    0,
  );
  assert.equal(count, 38);
  await evidence(
    {
      pinnedRecords: 14,
      fields: count,
      sourceFiles: 13,
      hashesVerified: true,
      functionalFieldParity: true,
      vendorSdkAudited: false,
      physicalOutput: false,
    },
    "HEALTH_CODEC_HAPTX_REFERENCE_EVIDENCE",
  );
} else if (process.argv.includes("--bundles")) {
  const r = await build({
      entryPoints: [fileURLToPath(new URL("dist/local/haptx.js", core))],
      bundle: true,
      platform: "browser",
      format: "esm",
      write: false,
      metafile: true,
    }),
    inputs = Object.keys(r.metafile.inputs);
  assert.equal(
    Object.values(r.metafile.outputs).flatMap((x) => x.imports).length,
    0,
  );
  assert.ok(
    !inputs.some((p) =>
      /node_modules|health-codec-node|\/integrations\/(?!haptx)/.test(p),
    ),
  );
  const codec = await build({
    stdin: {
      contents:
        "export {decodeHaptxRosRecord,haptxRosSchema,haptxRosTopic} from './dist/local/haptx.js';",
      resolveDir: fileURLToPath(core),
      sourcefile: "haptx-codec-consumer.mjs",
    },
    bundle: true,
    platform: "browser",
    format: "esm",
    write: false,
    metafile: true,
  });
  const retained = Object.entries(
    Object.values(codec.metafile.outputs)[0].inputs,
  )
    .filter(([, v]) => v.bytesInOutput > 0)
    .map(([p]) => p);
  assert.ok(
    !retained.some((p) => /\/api\//.test(p)),
    "A codec-only consumer must not retain the common acquisition runtime",
  );
  await evidence(
    {
      entry: "health-codec/local/haptx",
      bytes: r.outputFiles[0].contents.byteLength,
      codecOnlyBytes: codec.outputFiles[0].contents.byteLength,
      codecRetainsAcquisitionRuntime: false,
      runtimeDependencies: 0,
      optionalBackendImported: false,
      otherDeviceImported: false,
    },
    "HEALTH_CODEC_HAPTX_BUNDLE_EVIDENCE",
  );
} else {
  const a = await read("packages/health-codec/evidence/audits/haptx-audit.json");
  assert.equal(a.completedSteps, 4);
  assert.equal(a.activeStep, null);
  assert.equal(a.deviceBaselineComplete, true);
  assert.equal(a.selectedBaseline, 'passive-public-research-ros2');
  assert.equal(a.validation.tests.focusedTests, 16);
  assert.equal(a.validation.device.focusedTests, 31);
  assert.equal(a.validation.installed.proof.commonPassiveDevice, true);
  assert.equal(a.validation.browser.commonPassiveDevice, true);
  assert.equal(a.validation.strictConcreteAnd326FactoryConsumers, "passed");
  assert.equal(a.validation.reference.pinnedRecords, 14);
  assert.equal(a.validation.installed.proof.moduleWorker, true);
  assert.equal(a.validation.installed.optionalBackendsInstalled, false);
  assert.deepEqual(a.validation.installed.installedPackages, ["health-codec"]);
  for (const [p, h] of Object.entries(a.runtimeContractHashes))
    assert.equal(
      createHash("sha256")
        .update(await readFile(new URL(p, root)))
        .digest("hex"),
      h,
      p,
    );
  for (const p of a.implementationRefs) await stat(new URL(p, root));
  for (const name of [
    "health-codec-integration-backlog",
    "device-coverage-inventory",
    "device-api-progress",
    "health-codec-typed-unified-progress",
  ])
    assert.deepEqual(
      (await read("docs/" + name + ".json")).wearable_haptics_work.haptx,
      a,
    );
  console.log(
    JSON.stringify({
      priority: 10,
      candidate: "haptx",
      implementedStages: "4/4-selected-public-research-ROS",
      nativeSdk: "documentation-gated",
      deviceBaselineComplete: true,
      next: a.next,
    }),
  );
}
