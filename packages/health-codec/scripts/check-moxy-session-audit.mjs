import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const core = new URL("../", import.meta.url),
  workspace = new URL("../../../", import.meta.url);
const json = async (url) => JSON.parse(await readFile(url, "utf8"));
const a = await json(new URL("evidence/audits/moxy-step2-audit.json", core)),
  b = await json(
    new URL("docs/health-codec-integration-backlog.json", workspace),
  );
assert.equal(a.completedSteps, 2);
assert.equal(a.adapterImplemented, true);
assert.equal(a.public.deviceWrites, 0);
assert.deepEqual(a.public.commonMetrics, ["nirs"]);
assert.equal(a.resources.backgroundPolling, 0);
assert.equal(a.resources.readers, 1);
assert.equal(a.resources.maxCopiedInputChunkBytes, 1048576);
assert.equal(a.checks.codecAndSessionTests, 33);
const target = b.priority_plan.priorities
  .find((x) => x.number === 7)
  .targets.find((x) => x.id === "moxy");
assert.deepEqual(
  target.increments.slice(0, 2).map((x) => x.status),
  ["implemented", "implemented"],
);
assert.ok(b.moxy_direct_work.completedSteps >= 2);
for (const p of [
  "docs/device-coverage-inventory.json",
  "docs/device-api-progress.json",
  "docs/health-codec-typed-unified-progress.json",
])
  assert.deepEqual(
    (await json(new URL(p, workspace))).moxy_direct_work,
    b.moxy_direct_work,
  );
for (const p of [...a.implementationRefs, ...target.implementation_refs])
  await stat(new URL(p, workspace));
const manifest = await json(
  new URL("src/integrations/moxy/integration.json", core),
);
assert.deepEqual(
  manifest.routes.map((x) => x.kind),
  ["codec", "serial"],
);
assert.equal(manifest.commonHandles[0].name, "moxyDevice");
const pkg = await json(new URL("package.json", core));
assert.ok(pkg.files.includes("evidence/audits/moxy-step2-audit.json"));
assert.deepEqual(pkg.dependencies ?? {}, {});
const guide = await readFile(new URL("docs/optical/MOXY.md", core), "utf8");
for (const text of [
  "selected baseline 2/3",
  "moxyDevice",
  "connectMoxy",
  "getNirs()",
  "partialBytes",
  "quarantined",
  "GoldenCheetah",
  "No USB download",
])
  assert.ok(guide.includes(text), text);
console.log(
  JSON.stringify({
    completedSteps: 2,
    currentMirrors: 4,
    typedNativeCommon: true,
    sourceModelGatesExplicit: true,
    optionalBackendDependencies: 0,
  }),
);
