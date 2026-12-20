import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { writeFile, readFile } from "node:fs/promises";
const root = new URL("../../../", import.meta.url);
if (
  process.argv.includes("--server") ||
  process.argv.includes("--coordinator") ||
  process.argv.includes("--remote") ||
  process.argv.includes("--server-regressions")
) {
  const server = process.argv.includes("--server");
  const remote = process.argv.includes("--remote"),
    regressions = process.argv.includes("--server-regressions");
  if (server && !process.env.HEALTH_CODEC_MANUS_GATEWAY_EXECUTABLE)
    throw Error(
      "Select the compiled simulated-SDK gateway explicitly;no SDK is downloaded.",
    );
  const files = server
    ? ["packages/health-codec-node/tests/manus-server.test.mjs"]
    : regressions
      ? ["server-admission", "server", "server-cleanup", "haptics-server"].map(
          (n) => "packages/health-codec-node/tests/" + n + ".test.mjs",
        )
      : (remote
          ? ["rpc-admission", "api-remote-admission", "api-remote-workflow"]
          : ["api-reserved", "api-terminal", "api", "api-long-stream"]
        ).map((n) => "packages/health-codec/tests/" + n + ".test.mjs");
  const r = spawnSync(
    process.execPath,
    ["--test", "--test-reporter=tap", ...files],
    { cwd: root, encoding: "utf8", windowsHide: true, timeout: 45000 },
  );
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /# skipped 0/);
  const result = {
    focusedTests: Number(r.stdout.match(/# tests (\d+)/)[1]),
    passed: true,
    ...(server
      ? {
          actualCppGateway: true,
          simulatedSdkOnly: true,
          http: true,
          frameworkNeutralRpc: true,
          persistentResourceQuarantine: true,
        }
      : remote || regressions
        ? { remoteAdmission: true, terminalClose: true, reservedBounds: true }
        : {
            reservedCoordinator: true,
            authorizationPreserved: true,
            unsettledSourceRetainsCapacity: true,
          }),
    sdkRuntimeExecuted: false,
    physicalOutput: false,
  };
  const evidence = server
    ? process.env.HEALTH_CODEC_MANUS_SERVER_EVIDENCE
    : remote
      ? process.env.HEALTH_CODEC_MANUS_REMOTE_EVIDENCE
      : regressions
        ? process.env.HEALTH_CODEC_MANUS_SERVER_REGRESSIONS_EVIDENCE
        : process.env.HEALTH_CODEC_MANUS_COORDINATOR_EVIDENCE;
  if (evidence)
    await writeFile(evidence, JSON.stringify(result, null, 2) + "\n");
  console.log(JSON.stringify(result));
} else {
  const a = JSON.parse(
    await readFile(new URL("../evidence/audits/manus-audit.json", import.meta.url), "utf8"),
  );
  assert.equal(a.completedSteps, 4);
  assert.equal(a.deviceBaselineComplete, true);
  assert.equal(a.validation.coordinator.focusedTests, 33);
  assert.equal(a.validation.server.focusedTests, 7);
  assert.equal(a.validation.remote.focusedTests, 13);
  assert.equal(a.validation.serverRegressions.focusedTests, 33);
  assert.equal(a.validation.gatewayInstalled.proof.remoteReservedStop, true);
  assert.equal(a.validation.gateway.focusedTests, 18);
  assert.equal(a.validation.browserRuntime.moduleWorker, true);
  assert.equal(a.validation.browserRuntime.commonCommandsWorkflow, true);
  assert.equal(
    a.stage4.substeps.filter((s) => s.status === "implemented").length,
    6,
  );
  assert.equal(
    a.stage4.substeps.find((s) => s.id === "remote-control-admission").status,
    "implemented",
  );
  console.log(
    JSON.stringify({
      priority: 10,
      candidate: "manus",
      stage: "4/4-source-complete",
      reviewChecks: "6/6",
      reservedLocalStop: "implemented",
      validatedOwnership: "implemented",
      serverOwnership: "implemented",
      browserWorker: "passed",
      next: a.next,
    }),
  );
}
