import assert from "node:assert/strict";
import { readFile, writeFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { resolve, relative } from "node:path";
import * as api from "../dist/local/viatom.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = async (name) =>
  JSON.parse(await readFile(resolve(root, name), "utf8"));
const coverage = await read("evidence/coverage/viatom-coverage.json"),
  audit = coverage.supportAudit,
  inventory = audit.inventory,
  rows = audit.models,
  extra = audit.additionalSdkModelSelections,
  pkg = await read("package.json"),
  manifest = await read("src/integrations/viatom/integration.json");
const digest = (data) =>
  createHash("sha256").update(JSON.stringify(data)).digest("hex");
const accepted = new Set([
  "implemented-selection",
  "implemented-profile",
  "remaining",
  "separate-scope",
]);
assert.equal(rows.length, 127);
assert.equal(new Set(rows.map((x) => x.label)).size, 127);
assert.equal(new Set(rows.map((x) => x.sdkModelId)).size, 127);
assert.equal(
  digest(rows.map((x) => [x.label, x.modelConstant])),
  inventory.sourceLabelPairsSha256,
);
const sourceRows = rows.map((x) => [
  x.sourceOrdinal,
  x.label,
  x.modelConstant,
  x.sdkModelConstant ?? x.modelConstant,
  x.sdkModelId,
  x.registryTarget,
  x.handler,
]);
assert.equal(
  digest(sourceRows),
  coverage.sourcePins.originalModelInventory.sourceRegistryRowsSha256,
);
const counts = {},
  sources = new Map();
const source = async (name) => {
  const path = resolve(root, name);
  assert.ok(!relative(root, path).startsWith(".."), "Source outside package");
  if (!sources.has(name)) sources.set(name, await readFile(path, "utf8"));
  return sources.get(name);
};
async function binding(row) {
  const b = row.binding;
  assert.ok(
    b && ["model-table", "model-option", "explicit-profile"].includes(b.kind),
  );
  assert.equal(typeof api[b.nativeFactory], "function", b.nativeFactory);
  assert.equal(typeof api[b.commonFactory], "function", b.commonFactory);
  const key =
    b.entry === "health-codec/local/viatom"
      ? "./local/viatom"
      : "./" + b.entry.slice("health-codec/".length);
  assert.ok(pkg.exports[key], b.entry);
  const module = await import(
    new URL(
      "../" + pkg.exports[key].import.replace(/^\.\//, ""),
      import.meta.url,
    )
  );
  assert.equal(typeof module[b.nativeFactory], "function");
  assert.equal(typeof module[b.commonFactory], "function");
  await stat(resolve(root, b.guide));
  const text = await source(b.source);
  if (b.kind === "model-table") {
    const table = api[b.tableExport];
    assert.ok(
      table && Object.isFrozen(table) && Object.hasOwn(table, b.selection),
      b.selection,
    );
    const value = table[b.selection],
      id = typeof value === "number" ? value : value.sdkModelId;
    if (id !== undefined) assert.equal(id, row.sdkModelId, b.selection);
    assert.ok(text.includes(b.selection), b.selection);
  } else {
    assert.ok(text.includes('"' + b.profile + '"'), b.profile);
    if (b.kind === "model-option")
      assert.ok(text.includes('"' + b.selection + '"'), b.selection);
  }
  assert.ok(
    manifest.commonHandles.some((h) => h.name === b.commonFactory),
    "Factory missing from manifest: " + b.commonFactory,
  );
}
for (let i = 0; i < rows.length; i++) {
  const row = rows[i];
  assert.equal(row.sourceOrdinal, i + 1);
  assert.ok(accepted.has(row.status));
  assert.ok(Number.isInteger(row.sdkModelId) && row.sdkModelId > 0);
  assert.match(row.handler, /^(doab|doah)\/\w+$/);
  assert.ok(Number.isInteger(row.registryTarget));
  assert.equal(row.physicalAcceptance, false);
  counts[row.status] = (counts[row.status] ?? 0) + 1;
  if (row.status.startsWith("implemented-")) {
    await binding(row);
    assert.equal(row.entry, row.binding.entry);
  } else {
    assert.ok(row.reason);
    if (row.status === "remaining")
      assert.ok(row.nextWork && row.entry === null);
    else {
      assert.equal(typeof api[row.relatedFactory], "function");
      await stat(resolve(root, row.guide));
    }
  }
  if (row.sdkModelConstant) assert.ok(row.sourceCorrection);
}
assert.deepEqual(counts, inventory.statusCounts);
assert.equal(
  inventory.implementedSelectedRoutes,
  (counts["implemented-selection"] ?? 0) + (counts["implemented-profile"] ?? 0),
);
assert.equal(inventory.closureComplete, !(counts.remaining > 0));
assert.deepEqual(
  rows.filter((x) => x.status === "remaining").map((x) => x.label),
  inventory.remainingLabels,
);
const originalIds = new Set(rows.map((x) => x.sdkModelId));
assert.equal(new Set(extra.map((x) => x.sdkModelId)).size, extra.length);
for (const row of extra) {
  assert.ok(!originalIds.has(row.sdkModelId));
  assert.equal(row.physicalAcceptance, false);
  await binding(row);
}
assert.equal(inventory.additionalSdkSelections, extra.length);
if (inventory.closureComplete) {
  assert.equal(inventory.implementedSelectedRoutes, 126);
  assert.equal(counts["separate-scope"], 1);
  assert.equal(coverage.targetComplete, true);
  assert.equal(coverage.vendorWideCoverage, false);
  const bs1 = rows.find((x) => x.sdkModelId === 185);
  assert.equal(bs1.status, "implemented-profile");
  assert.equal(bs1.binding.commonFactory, "viatomBs1Device");
  assert.ok(!("partialBindings" in bs1) && !("nextWork" in bs1));
  assert.equal(typeof api.viatomBs1FileDevice, "function");
  assert.equal(api.viatomBs1Access.encryptedSession.implemented, false);
  assert.equal(api.viatomBs1Access.nativeHandshake, false);
  assert.equal(
    api.viatomBs1Access.encryptedSession.status,
    "requires-session-contract",
  );
}

const escape = (text) => String(text).replaceAll("|", "\\|");
const route = (row) =>
  row.binding
    ? `\`${row.binding.commonFactory}\`; ${row.binding.kind === "model-table" ? `model \`${row.binding.selection}\`` : `profile \`${row.binding.profile}\`${row.binding.selection ? `, model \`${row.binding.selection}\`` : ""}`} ([guide](${row.binding.guide}))`
    : `[${row.status === "remaining" ? "Implementation remaining" : "Separate veterinary scope"}](${row.guide})`;
const intro = [
  "# Wellue/Viatom original model inventory",
  "",
  "Generated from `evidence/coverage/viatom-coverage.json#supportAudit.models`; this is a report, not a second label/route owner. Run `node scripts/check-viatom-inventory.mjs --write` after updating the ledger; run without `--write` to check it.",
  "",
  `All **127 original manufacturer labels** are accounted for: **${counts["implemented-selection"] ?? 0} named selections**, **${counts["implemented-profile"] ?? 0} explicit shared-profile routes**, **${counts["separate-scope"] ?? 0} separate-scope labels**, **${counts.remaining ?? 0} remaining implementations**. **${extra.length} additional existing SDK selections** are listed separately. These are conditional code/protocol routes, not 127 independently accepted devices, firmware versions or clinical claims.`,
  "",
  `Original source: [manufacturer README](${audit.source.url}), commit \`${audit.source.commit}\`, Git blob \`${audit.source.gitBlob}\`. The source spellings/order/constants are retained verbatim, including mistakes. SDK constants/registry were independently checked against the pinned1.3.9 archive; hashes and registry digest are in \`sourcePins.originalModelInventory\`.`,
  "",
  "## Dispositions and setup",
  "",
  "- **implemented-selection**: choose the exact existing model-table selection shown. Different source/selection spellings are explicit; no runtime alias was added.",
  "- **implemented-profile**: use the existing documented profile, exact required INFO/serial/branch/firmware/response pins and caller-selected transport. Shared source dispatch alone does not select the profile or prove arbitrary firmware compatibility. SDK model ID is not assumed to equal a reported INFO deviceType.",
  "- **remaining**: listed implementation work remains unresolved; this disposition prevents selected source-inventory closure.",
  "- **separate-scope**: veterinary relevance remains separate from the human-health queue. Available shared codecs do not silently establish veterinary product acceptance.",
  "",
  "Every route keeps its guide's units, clocks, raw/native data, source-specific limitations, ownership and finite/stream lifecycle. BLE/host-link or saved-byte access does not add WPS/WiFi/cloud/ClassicSPP access. Encryption is supported only where a separate reviewed contract is explicitly implemented; the native ventilator encryption gate remains open. Real-device/current-firmware/mobile/USB/throughput/recovery acceptance remains priority1,last. No SDK/backend download, new import or dependency is required by this report.",
  "",
  "## Remaining implementation and source corrections",
  "",
  ...rows
    .filter(
      (x) =>
        x.status === "remaining" ||
        x.status === "separate-scope" ||
        x.sourceCorrection,
    )
    .map(
      (x) =>
        `- **${escape(x.label)} / SDK${x.sdkModelId}**: ${x.sourceCorrection ?? x.reason}`,
    ),
  "",
  inventory.remainingLabels.includes("BBSM BS1")
    ? "BBSM BS1/185 is distinct from BBSM S1/64 in the common Oxy model table. Its live/native INFO/configuration/battery/respiration/posture/temperature baseline and F1/F2/F3/F4 directory/download/source FileContent/native-saved finite handles are implemented ([guide](docs/home-health/viatom/VIATOM-BBSM-BS1.md)). The source FileContent is uninterpreted bytes, with no supplied stored sensor/clock schema; no decoder is invented. Final session/access/inventory reconciliation remains under original-inventory-closure. It remains an incomplete target, not an approval gate or a completed Oxy alias. Wellue stays in progress."
    : "Every original human label now has an explicit selected binding:126 human source labels plus1 separate veterinary label;38 additional SDK selections remain separately counted. BS1 live/native/stored-source/access audits are complete for its selected plaintext baseline. BS1 and ventilator native encrypted sessions remain requires-session-contract,not implemented;BS1 stored content remains uninterpreted. All15 selected Wellue model groups are reconciled;this is not all-firmware/device/physical acceptance. Next actionable priority:3 Sleep/PAP,ResMed.",
  "",
  "## Original127 source labels",
  "",
  "| # | Original label | Original constant → SDK constant / ID | Source handler | Health-codec route | Disposition / additional limits |",
  "| --- | --- | --- | --- | --- | --- |",
  ...rows.map(
    (x) =>
      `| ${x.sourceOrdinal} | ${escape(x.label)} | \`${x.modelConstant}\`${x.sdkModelConstant ? ` → \`${x.sdkModelConstant}\`` : ""} / ${x.sdkModelId} | \`${x.handler}\` | ${route(x)} | ${escape(x.status)}${x.routeLimit ? ": " + escape(x.routeLimit) : ""}${x.selectionSpellingNote ? "; " + escape(x.selectionSpellingNote) : ""} |`,
  ),
  "",
  "## Additional SDK selections",
  "",
  "These existing selections were outside the original127 README heading labels; they do not increase the original source count or imply additional wire protocols.",
  "",
  "| Selection | SDK constant / ID | Source handler | Existing route |",
  "| --- | --- | --- | --- |",
  ...extra.map(
    (x) =>
      `| ${escape(x.selection)} | \`${x.modelConstant}\` / ${x.sdkModelId} | \`${x.handler}\` | ${route(x)} |`,
  ),
  "",
  "## Reproduce the source audit",
  "",
  "From a repository checkout, provide the pinned manufacturer README, SDK archive and matching classes.jar yourself, plus a JDK `javap` executable. The optional audit script reads public constant/registry structure, verifies archive and Git-blob hashes, and emits protocol metadata/class hashes. It never executes the vendor SDK, downloads a backend or reads private resource/key files.",
  "",
  "```text",
  "python scripts/audit-viatom-inventory.py --readme <README.md> --aar <SDK.aar> --jar <classes.jar> --javap <javap> --output <audit.json>",
  "node scripts/check-viatom-inventory.mjs",
  "```",
  "",
  "The default JavaScript checker needs only the repository/build. It validates all dispositions, concrete exports/selectors/profiles/source pointers, manifest handles, original source/registry digests, non-overlapping additional selections and this generated guide. Full native/device tests remain separate focused checks; this inventory audit is not a hardware test.",
  "",
  "[Selected route overview](docs/home-health/viatom/VIATOM-SUPPORT.md) · [Main Viatom guide](docs/home-health/viatom/VIATOM.md)",
  "",
];
const report = intro.join("\n");
if (process.argv.includes("--write"))
  await writeFile(resolve(root, inventory.guide), report);
else
  assert.equal(
    await readFile(resolve(root, inventory.guide), "utf8"),
    report,
    "Run inventory checker --write",
  );
console.log(
  JSON.stringify({
    originalLabels: rows.length,
    dispositions: counts,
    additionalSdkSelections: extra.length,
    physicalAcceptanceClaims: 0,
    unresolved: inventory.remainingLabels,
    report: process.argv.includes("--write") ? "generated" : "checked",
  }),
);
