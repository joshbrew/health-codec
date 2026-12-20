/** One current-state/mirror check shared by historical increment audits. */
import assert from "node:assert/strict";
import { assertPriorityReached } from "./assert-priority-reached.mjs";
export async function checkDatexAuditState(b, w, read) {
  const final = Boolean(w.finalAuditComplete),
    parts = w.step3Parts;
  assert.equal(w.completedSteps, final ? 3 : w.step2Implemented ? 2 : 1);
  assert.equal(w.currentStep, final || w.step2Implemented ? 3 : 2);
  assert.equal(w.commonDeviceImplemented, Boolean(w.step2Implemented));
  assert.equal(w.liveTransportImplemented, Boolean(w.activeStartupImplemented));
  if (final) {
    assert.equal(w.status, "implemented");
    assert.equal(w.audit, "packages/health-codec/evidence/audits/datex-final-audit.json");
    assert.equal(
      w.activeAudit,
      "packages/health-codec/evidence/audits/datex-step3-active-audit.json",
    );
    assert.equal(w.step3CompletedParts, 3);
    assert.ok(parts.every((p) => p.status === "implemented"));
  } else assert.equal(w.status, "in_progress");
  for (const n of [
    "device-coverage-inventory",
    "device-api-progress",
    "health-codec-typed-unified-progress",
  ]) {
    const j = await read("docs/" + n + ".json");
    assert.deepEqual(j.ge_bedside_work, w);
    assert.equal(j.bedside_monitor_work.next, w.next);
  }
  const t = b.priority_plan.priorities
      .find((p) => p.number === 9)
      .targets.find((t) => t.id === "bedside-monitors"),
    ge = t.other_model_audits.find((m) => m.id === "ge-bedside-models");
  assertPriorityReached(b.priority_plan, 9);
  assert.ok(["in_progress", "partial_gated"].includes(t.status));
  const actionable =
    t.other_model_audits.find((m) => m.status === "in_progress") ??
    t.other_model_audits.find((m) => m.status === "queued");
  if (actionable) assert.equal(t.active_model_audit, actionable.id);
  else {
    assert.equal(t.status, "partial_gated");
    assert.equal(t.active_model_audit, null);
    assert.notEqual(b.priority_plan.active_target, "bedside-monitors");
    assert.ok(
      t.other_model_audits.every((m) =>
        ["implemented", "partial_gated", "access_gated"].includes(m.status),
      ),
    );
  }
  assert.equal(ge.status, final ? "implemented" : "in_progress");
  assert.deepEqual(ge.increments, w.increments);
  if (parts) assert.deepEqual(ge.increments[2].substeps, parts);
  assert.equal(b.bedside_monitor_work.completedSteps, 3);
  assert.equal(b.bedside_monitor_work.selectedBaselineComplete, true);
  assert.equal(b.bedside_monitor_work.next, w.next);
  if (!final)
    assert.ok(
      t.other_model_audits
        .filter((m) => m.id !== "ge-bedside-models")
        .every((m) => m.status === "queued"),
    );
  return t;
}
