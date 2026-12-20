/** Research inventory report;the numbered backlog remains the sole work-state owner. */
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const b = await read("docs/health-codec-integration-backlog.json"),
  a = b.haptics_candidate_inventory;
assert.equal(a.group_count, a.groups.length);
assert.equal(
  a.candidate_count,
  a.groups.reduce((n, g) => n + g.candidates.length, 0),
);
assert.equal(
  new Set(a.groups.flatMap((g) => g.candidates.map((c) => c.id))).size,
  a.candidate_count,
);
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read(`docs/${name}.json`)).haptics_candidate_inventory,
    a,
  );
const p = b.priority_plan.priorities.find((p) => p.number === 10);
const esc = (s) => s.replaceAll("|", "\\|").replace(/[\r\n]+/g, " ");
const lines = [
  "# Haptics integration candidates",
  "",
  `Reviewed ${a.reviewed_at}. **${a.candidate_count} candidates in ${a.group_count} groups**. Research inventory,not device support. Work state and order belong to [priority10 in the numbered queue](health-codec-priority-queue.md). No native SDK,driver,mobile plugin or gateway is installed by this inventory.`,
  "",
  "Source data: `health-codec-integration-backlog.json#haptics_candidate_inventory`. Candidate IDs and groups are distinct from supported runtime integration IDs.",
  "",
];
for (const g of a.groups) {
  const t = p.targets.find((t) => t.id === g.id);
  assert.ok(t, "Missing numbered target:" + g.id);
  assert.deepEqual(
    t.increments[0].substeps.map((s) => s.id),
    g.candidates.map((c) => c.id),
  );
  lines.push(
    "## " + g.name,
    "",
    "| Candidate | Route / contract boundary |",
    "| --- | --- |",
  );
  for (const c of g.candidates) {
    assert.equal(c.implemented, false);
    assert.equal(c.physical_acceptance, false);
    assert.ok(c.evidence.length);
    for (const e of c.evidence) assert.equal(new URL(e.url).protocol, "https:");
    lines.push(
      `| **${esc(c.name)}** | ${esc(c.boundary)} ${c.evidence.map((e, i) => `[developer source ${i + 1}](${e.url})`).join(", ")} |`,
    );
  }
  lines.push("");
}
lines.push(
  "## API and runtime rules",
  "",
  ...a.implementation_rules.map((x) => "- " + x),
  "",
);
const path = new URL(a.guide, root),
  text = lines.join("\n");
if (process.argv.includes("--check"))
  assert.equal(
    (await readFile(path, "utf8")).replace(/\r\n/g, "\n"),
    text,
    "Stale haptics report",
  );
else await writeFile(path, text);
console.log(
  JSON.stringify({
    hapticsCandidates: a.candidate_count,
    groups: a.group_count,
    implemented: 0,
    mirrors: 4,
    report: process.argv.includes("--check") ? "checked" : "generated",
  }),
);
