import assert from "node:assert/strict";
/** Historical integration evidence stays valid when the canonical queue advances.
 * Advancing is allowed only after the audited priority has no actionable targets. */
export function assertPriorityReached(plan, number) {
  const current = plan.execution_order.indexOf(plan.active_priority),
    audited = plan.execution_order.indexOf(number),
    p = plan.priorities.find((p) => p.number === number);
  assert.ok(
    audited >= 0 && current >= audited && p,
    "Queue has not reached the audited priority",
  );
  if (plan.active_priority !== number) {
    assert.ok(
      ["implemented", "partial_gated"].includes(p.status),
      "Cannot leave an unresolved priority",
    );
    assert.ok(
      p.targets.every((t) =>
        ["implemented", "partial_gated", "access_gated", "excluded"].includes(
          t.status,
        ),
      ),
      "Actionable targets remain in the audited priority",
    );
  }
}
