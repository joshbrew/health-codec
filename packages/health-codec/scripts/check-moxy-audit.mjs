import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const workspace = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url);
const json = async (url) => JSON.parse(await readFile(url, "utf8"));
const a = await json(new URL("evidence/audits/moxy-step1-audit.json", core));
assert.equal(a.completedSteps, 1);
assert.equal(a.adapterImplemented, false);
assert.equal(a.resources.partialBufferBytes, 20);
assert.equal(a.contract.thbUnit, null);
assert.equal(a.contract.checksum, false);
assert.match(a.source.sha256, /^[a-f0-9]{64}$/);
const b = await json(
  new URL("docs/health-codec-integration-backlog.json", workspace),
);
const p = b.priority_plan.priorities.find((x) => x.number === 7),
  t = p.targets.find((x) => x.id === "moxy");
assert.equal(t.increments[0].status, "implemented");
assert.ok(b.moxy_direct_work.completedSteps >= 1);
for (const path of [
  "docs/device-coverage-inventory.json",
  "docs/device-api-progress.json",
  "docs/health-codec-typed-unified-progress.json",
])
  assert.deepEqual(
    (await json(new URL(path, workspace))).moxy_direct_work,
    b.moxy_direct_work,
  );
for (const path of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(path, workspace));
const pkg = await json(new URL("package.json", core));
assert.ok(pkg.exports["./local/moxy"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
const guide = await readFile(new URL("docs/optical/MOXY.md", core), "utf8");
for (const token of [
  "selected baseline 1/3",
  "low nibble first",
  "thb.unit",
  "consumed prefix",
  "not-defined",
])
  assert.ok(guide.includes(token), token);
console.log(
  JSON.stringify({
    sourcePin: true,
    typedRawContract: true,
    queueMirrors: 4,
    completedSteps: 1,
    physicalHardware: false,
  }),
);
