import assert from "node:assert/strict";
import { assertPriorityReached } from "./assert-priority-reached.mjs";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { decodeMendiMessage, mendiProtocol } from "../dist/local/mendi.js";
const root = new URL("../", import.meta.url),
  workspace = new URL("../../", root);
const read = async (base, p) =>
  JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read(root, "evidence/audits/mendi-step1-audit.json"),
  pkg = await read(root, "package.json"),
  manifest = await read(root, "src/integrations/mendi/integration.json"),
  catalog = await read(root, "integration-catalog.json");
assert.equal(a.completedSteps, 1);
assert.equal(a.totalSteps, 3);
assert.equal(a.adapterImplemented, false);
assert.equal(a.sources.length, 5);
assert.equal(a.contract.fieldDeclarations, 33);
assert.equal(a.validation.currentCoreChecks, 24);
assert.equal(a.validation.totalFocusedChecksThisIncrement, 27);
assert.equal(
  a.validation.currentCoreChecks +
    a.validation.independentReferenceProofs +
    a.validation.actualBrowserWorkerProofs +
    a.validation.offlineTarballChecks,
  27,
);
assert.equal(a.validation.strictPublicHints, true);
assert.equal(a.validation.optionalBackendsInstalled, 0);
assert.equal(a.validation.physicalHardware, false);
assert.equal(a.referenceProof.syntheticVectors, 28);
assert.equal(a.referenceProof.comparedFields, 73);
assert.equal(a.referenceProof.independentPythonStruct, true);
assert.deepEqual(
  new Set(a.referenceProof.messageKinds),
  new Set(a.contract.messageKinds),
);
assert.equal(a.browserProof.actualModuleWorker, true);
assert.equal(a.browserProof.physicalHardware, false);
assert.equal(a.browserProof.optionalBackends, 0);
assert.equal(a.installedPackageProof.offlineTarballInstall, "passed");
assert.deepEqual(a.installedPackageProof.installedPackages, ["health-codec"]);
assert.equal(a.installedPackageProof.optionalBackendsInstalled, false);
assert.equal(a.installedPackageProof.workspaceLinks, false);
assert.equal(a.installedPackageProof.proof.allSixMessageKinds, true);
assert.equal(a.installedPackageProof.proof.sourceNoticePackaged, true);
assert.equal(a.installedPackageProof.proof.guideAndAuditPackaged, true);
assert.deepEqual(manifest.routes[0].entrypoints, a.publicEntries);
assert.equal(manifest.routes[0].kind, "codec");
assert.ok(
  manifest.commonHandles.every(
    (h) =>
      h.name === "mendiDevice" &&
      h.source === "device.ts" &&
      h.import === "health-codec/local/mendi",
  ),
);
assert.deepEqual(
  catalog.integrations.find((i) => i.id === "mendi").routes[0].entrypoints,
  a.publicEntries,
);
assert.ok(
  pkg.exports["./local/mendi"].types && pkg.exports["./local/mendi"].import,
);
assert.equal(Object.keys(pkg.dependencies ?? {}).length, 0);
assert.equal(
  mendiProtocol.characteristics.diagnostics,
  "fc3eabb5-c6c4-49e6-922a-6e551c455af5",
);
for (const p of a.implementationRefs)
  assert.ok((await stat(new URL(p, workspace))).isFile(), p);
let hashed = 0;
if (process.argv.includes("--sources")) {
  const path = process.argv[process.argv.indexOf("--sources") + 1];
  assert.ok(path);
  for (const s of a.sources) {
    assert.ok(!s.file.includes(".."));
    const b = await readFile(resolve(path, s.file));
    assert.equal(b.length, s.bytes);
    assert.equal(createHash("sha256").update(b).digest("hex"), s.sha256);
    assert.equal(s.executed, false);
    assert.equal(s.packaged, false);
    hashed++;
  }
  const proto = await readFile(resolve(path, "device_v4.proto"), "utf8");
  let fields = 0,
    kinds = 0;
  for (const match of proto.matchAll(/message\s+(\w+)\s*\{([^}]+)\}/g)) {
    const kind = match[1].toLowerCase(),
      names = [
        ...match[2].matchAll(
          /^\s*(?:int32|uint32|bool|float|fixed32|bytes|Adc)\s+(\w+)\s*=\s*\d+\s*;/gm,
        ),
      ].map((m) => m[1]);
    const packet = decodeMendiMessage(
      kind,
      new Uint8Array(kind === "frame" ? [8, 0] : []),
    );
    assert.deepEqual(Object.keys(packet.value), names);
    fields += names.length;
    kinds++;
  }
  assert.equal(fields, 33);
  assert.equal(kinds, 6);
}
let mirrors = 0;
if (process.argv.includes("--work-state")) {
  const paths = [
    "health-codec-integration-backlog",
    "device-coverage-inventory",
    "device-api-progress",
    "health-codec-typed-unified-progress",
  ];
  const docs = await Promise.all(
      paths.map((p) => read(workspace, "docs/" + p + ".json")),
    ),
    w = docs[0].mendi_direct_work;
  for (const d of docs) {
    assert.deepEqual(d.mendi_direct_work, w);
    assert.deepEqual(d.hamamatsu_direct_work, docs[0].hamamatsu_direct_work);
  }
  const current = await read(workspace, w.audit);
  assert.deepEqual(w.validation, current.validation);
  assert.deepEqual(w.installedPackageProof, current.installedPackageProof);
  assert.ok(w.completedSteps >= 1);
  assert.equal(docs[0].hamamatsu_direct_work.status, "access_gated");
  assert.equal(docs[0].hamamatsu_direct_work.adapterImplemented, false);
  const plan = docs[0].priority_plan,
    p = plan.priorities.find((p) => p.number === 7);
  assertPriorityReached(plan, 7);
  assert.equal(
    p.targets.find((t) => t.id === "hamamatsu").status,
    "access_gated",
  );
  assert.equal(
    p.targets.find((t) => t.id === "mendi").increments[0].status,
    "implemented",
  );
  mirrors = docs.length;
}
console.log(
  JSON.stringify({
    selectedStep: "1/3",
    messageKinds: 6,
    fieldDeclarations: 33,
    focusedChecks: 27,
    hashedSources: hashed,
    workStateMirrors: mirrors,
    physicalHardware: false,
    transportImplemented: false,
  }),
);
