import assert from "node:assert/strict";
import { assertPriorityReached } from "./assert-priority-reached.mjs";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/intellivue-step2-control-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json"),
  w = b.bedside_monitor_work;
assert.equal(a.liveControlImplemented, true);
assert.equal(a.liveTransportImplemented, false);
assert.equal(a.completedSteps, 1);
assert.equal(a.currentStep, 2);
assert.equal(a.newImports, 0);
assert.equal(a.newRuntimeDependencies, 0);
assert.deepEqual(
  a.step2Parts.map((p) => p.status),
  ["implemented", "implemented", "in_progress"],
);
assert.equal(a.validation.totalFocusedTests, 60);
assert.equal(a.validation.newCoreTests, 14);
assert.equal(a.validation.relatedCoreTests, 45);
assert.equal(a.validation.relatedHttpTests, 1);
const r = a.validation.independentReference;
assert.equal(r.independentAssociationVectors, 256);
assert.equal(r.independentMdsAcknowledgments, 256);
assert.equal(r.independentPollVectors, 256);
assert.equal(r.encodedBytes, 78992);
assert.equal(
  r.sha256,
  "321059a5972aaf6671c2471526177cae484611499eb7cbf893bf041108a6f796",
);
for (const k of [
  "actualModuleWorker",
  "acceptedCapabilities",
  "mdsNativeViews",
  "matchingAcknowledgment",
  "extendedPoll",
  "fixedShutdownBytes",
])
  assert.equal(a.validation.actualBrowserWorker[k], true, k);
const installed = a.validation.isolatedCoreInstall;
assert.equal(installed.offlineTarballInstall, "passed");
assert.deepEqual(installed.installedPackages, ["health-codec"]);
assert.equal(installed.workspaceLinks, false);
assert.equal(installed.optionalBackendsInstalled, false);
assert.equal(a.validation.liveSession, false);
assert.equal(a.validation.physicalHardware, false);
assert.equal(w.liveControlImplemented, true);
assert.equal(w.liveTransportImplemented, Boolean(w.step2ActiveImplemented));
assert.equal(
  w.completedSteps,
  w.selectedBaselineComplete ? 3 : w.liveTransportImplemented ? 2 : 1,
);
assert.equal(w.currentStep, w.liveTransportImplemented ? 3 : 2);
if (!w.liveTransportImplemented) assert.equal(w.scope, a.scope);
else
  assert.equal(
    w.controlAudit,
    "packages/health-codec/evidence/audits/intellivue-step2-control-audit.json",
  );
if (!w.liveTransportImplemented) assert.deepEqual(w.validation, a.validation);
if (!w.liveTransportImplemented) assert.deepEqual(w.step2Parts, a.step2Parts);
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + name + ".json")).bedside_monitor_work,
    w,
  );
const t = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "bedside-monitors");
assertPriorityReached(b.priority_plan, 9);
assert.ok(
  t.status === "in_progress" ||
    (w.selectedBaselineComplete && t.status === "partial_gated"),
);
if (!w.liveTransportImplemented) assert.deepEqual(t.remaining, a.remaining);
assert.deepEqual(
  t.increments.map((p) => p.status),
  w.liveTransportImplemented
    ? [
        "implemented",
        "implemented",
        w.selectedBaselineComplete ? "implemented" : "in_progress",
      ]
    : ["implemented", "in_progress", "queued"],
);
for (const p of a.implementationRefs) await stat(new URL(p, root));
for (const f of [
  "docs/clinical/INTELLIVUE-CONTROL.md",
  "evidence/audits/intellivue-step2-control-audit.json",
])
  assert.ok((await read("package.json", core)).files.includes(f));
console.log(
  JSON.stringify({
    priority: 9,
    selected: "IntelliVue step2 in progress",
    liveControlWire: true,
    activeSession: false,
    focusedChecks: 60,
    independentEncodings: 768,
    mirrors: 4,
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
