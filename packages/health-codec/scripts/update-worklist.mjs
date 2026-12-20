/** The backlog JSON owns work state; this report is derived,not a second hand-maintained queue. */
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const backlog = await read("docs/health-codec-integration-backlog.json"),
  catalog = await read("packages/health-codec/integration-catalog.json"),
  pkg = await read("packages/health-codec/package.json");
const ids = new Set(catalog.integrations.map((i) => i.id));
// The numbered user plan has one state owner in the backlog;both reports derive from it.
const plan=backlog.priority_plan;
let priorityReport,priorityTable=[];
if(plan){
  const numbers=plan.priorities.map(p=>p.number),priorityStates=new Set(['queued','in_progress','implemented','partial_gated','access_gated','deferred_verification']),targetStates=new Set([...priorityStates,'excluded']);
  assert.deepEqual([...numbers].sort((a,b)=>a-b),[1,2,3,4,5,6,7,8,9,10]);
  assert.deepEqual([...plan.execution_order].sort((a,b)=>a-b),[1,2,3,4,5,6,7,8,9,10]);
  assert.ok(numbers.includes(plan.active_priority));
  const active=plan.priorities.find(p=>p.number===plan.active_priority);
  assert.ok(active.targets.some(t=>t.id===plan.active_target),'Active target must belong to active priority');
  const targetIds=new Set(),escape=value=>String(value).replaceAll('|','\\|').replace(/[\r\n]+/g,' '),state=value=>value.replaceAll('_',' ');
  priorityTable=['| # | Priority | State | Targets implemented | Partial/access-gated targets |','| --- | --- | --- | --- | --- |'];
  for(const p of plan.priorities){
    assert.ok(priorityStates.has(p.status));assert.ok(p.targets.length);
    for(const t of p.targets){assert.ok(!targetIds.has(t.id),'Duplicate priority target:'+t.id);targetIds.add(t.id);assert.ok(targetStates.has(t.status));assert.ok(t.scope&&Array.isArray(t.evidence)&&Array.isArray(t.implementation_refs));
      const modelIds=new Set();for(const model of t.model_groups??[]){assert.ok(model.id&&model.name&&targetStates.has(model.status));assert.ok(!modelIds.has(model.id),'Duplicate model group:'+model.id);modelIds.add(model.id);if(model.status==='implemented')assert.ok(model.scope&&model.implementation_refs?.length,'Implemented model groups need scope and evidence pointers:'+model.id);}
      if(t.status==='implemented'){assert.ok(t.evidence.length&&t.implementation_refs.length,'Implemented targets need evidence and implementation references:'+t.id);assert.ok((t.model_groups??[]).every(m=>['implemented','excluded'].includes(m.status)),'Unfinished model groups prevent vendor completion:'+t.id);}
      if(t.status==='access_gated')assert.ok(t.remaining.length&&t.evidence.length,'Access gates need a reason/requirement and source:'+t.id);
      if(t.status==='excluded')assert.ok(t.user_exclusion,'Exclusion requires an explicit user instruction:'+t.id);
    }
    if(p.status==='implemented'){assert.ok(p.completed_at);assert.ok(p.targets.every(t=>['implemented','excluded'].includes(t.status)),'A partial/gated priority cannot be called implemented:'+p.number);}
    const done=p.targets.filter(t=>t.status==='implemented').length,gated=p.targets.filter(t=>['access_gated','partial_gated'].includes(t.status)).length;
    priorityTable.push(`| ${p.number} | ${escape(p.title)} | ${state(p.status)} | ${done}/${p.targets.length} | ${gated} |`);
  }
  const activeTarget=active.targets.find(t=>t.id===plan.active_target),activeFamily=activeTarget.other_model_audits?.find(m=>m.id===activeTarget.active_model_audit)??activeTarget.model_groups?.find(m=>m.id===activeTarget.active_model_group)??backlog[activeTarget.candidate_audit_ref]?.candidates.find(c=>c.id===activeTarget.active_candidate);
  const lines=['# Health-codec numbered priority queue','','Generated from `health-codec-integration-backlog.json#priority_plan`. This file is a report,not a second state owner.','','**Active: priority '+active.number+'/10 — '+active.title+'.** Target: '+activeTarget.name+'.'+(activeFamily?' Active family: '+escape(activeFamily.name??activeFamily.id)+'.':''),'','Implementation order: '+plan.execution_order.join(' → ')+'. Physical/live-account acceptance is deferred to priority1 at the end. Routine focused code/type/reference checks remain part of implementation.','',...priorityTable,'','## Reporting and completion rules','',...plan.operating_rules.map(r=>'- '+r),'','Implementation completion requires:','',...plan.completion_requirements.map(r=>'- '+r),'','## Named targets',''];
  const appendParts=(parts,indent)=>{for(const part of parts){lines.push(`${' '.repeat(indent)}- [${part.status==='implemented'?'x':' '}] ${escape(part.name??part.id)} — ${state(part.status)}.`);appendParts(part.substeps??[],indent+2);}};
  for(const p of plan.priorities){lines.push('### '+p.number+'. '+p.title,'');for(const t of p.targets){lines.push(`- [${t.status==='implemented'?'x':' '}] **${escape(t.name)}** — ${state(t.status)}. ${escape(t.scope)}`);for(const e of t.evidence)lines.push('  - Evidence: '+(e.url?`[${escape(e.kind)}](${e.url})`:escape(e.kind))+'. '+escape(e.notes??''));for(const ref of t.implementation_refs)lines.push('  - Implementation: '+escape(typeof ref==='string'?ref:JSON.stringify(ref)));for(const [index,increment] of (t.increments??[]).entries()){lines.push(`  - [${increment.status==='implemented'?'x':' '}] Step${index+1}: **${escape(increment.id)}** — ${state(increment.status)}.`);appendParts(increment.substeps??[],4);}for(const audit of t.other_model_audits??[]){lines.push(`  - [${audit.status==='implemented'?'x':' '}] Bedside family: **${escape(audit.name??audit.id)}** — ${state(audit.status)}.${t.active_model_audit===audit.id?' Active family.':''}`);appendParts(audit.increments??[],4);}for(const model of t.model_groups??[])lines.push(`  - [${model.status==='implemented'?'x':' '}] Model group: **${escape(model.name)}** — ${state(model.status)}.${model.scope?' '+escape(model.scope):''}${model.candidate_labels?.length?' Candidates for review: '+escape(model.candidate_labels.join(', '))+'.':''}`);for(const next of t.remaining)lines.push('  - Remaining: '+escape(next));}lines.push('');}
  lines.push('## Existing access-gated follow-ups','','These remain tracked in addition to the numbered target list. They are not newly completed implementations.','',...plan.access_followups.map(x=>'- [ ] **'+x.name+'** — '+state(x.status)+'. '+x.next_requirement),'','## History','',...plan.history.map(h=>'- '+h.date+' — priority '+h.priority+(h.target?' / '+h.target:'')+': '+h.action),'');
  priorityReport=lines.join('\n');
}
assert.equal(
  backlog.current_coverage.integrationFolders,
  catalog.integrations.length,
);
const imports = Object.values(pkg.exports).filter(
  (e) => e.import?.endsWith(".js") && !e.import.startsWith("./dist/workers/"),
).length;
assert.equal(backlog.current_coverage.publicImports, imports);
for (const group of backlog.remaining_market_groups)
  for (const ref of group.implementation_refs ?? [])
    for (const id of ref.integrations)
      assert.ok(ids.has(id), "Unresolved integration reference:" + id);
const lines = [
  "# Health-codec remaining work",
  "",
  "Generated from `health-codec-integration-backlog.json`; update that file,then run `node packages/health-codec/scripts/update-worklist.mjs`. Check with `--check`.",
  "",
  `Current: **${ids.size} integration folders**, **${imports} inert core imports**, **${backlog.current_coverage.nativeModelProfiles} native model profiles**. Folder presence includes source-specific,partial and approval-gated routes;it does not establish physical acceptance.`,
  "",
  "## Execution queue",
  "",
  "| Work | State | Scope |",
  "| --- | --- | --- |",
];
for (const item of backlog.execution_queue)
  lines.push(
    `| ${item.title ?? item.id.replaceAll("-", " ")} | ${item.status.replaceAll("-", " ")} | ${item.scope.join("; ")} |`,
  );
if(plan)lines.splice(lines.indexOf('## Execution queue'),0,'## Numbered priority plan','',`Active: **priority ${plan.active_priority}/10**. Order: ${plan.execution_order.join(' → ')}. [Full target checklist](health-codec-priority-queue.md).`,'',...priorityTable,'');
lines.push("", "## Existing integration gaps", "");
for (const item of backlog.ordered_work) {
  if (!item.needs?.length) continue;
  lines.push(
    `### ${item.name ?? item.id}`,
    "",
    item.status,
    "",
    ...item.needs.map((n) => "- " + n),
    "",
  );
}
lines.push(
  "## Remaining market candidates",
  "",
  "These are research/model targets. Existing references below identify only implemented subsets or platform routes,not blanket brand coverage.",
  "",
);
for (const group of backlog.remaining_market_groups) {
  lines.push(`### ${group.label}`, "");
  const bound = new Set((group.implementation_refs ?? []).map((r) => r.name)),
    candidates = group.names.filter((n) => !bound.has(n));
  if (candidates.length)
    lines.push("Unmapped candidates: " + candidates.join("; ") + ".", "");
  for (const ref of group.implementation_refs ?? [])
    lines.push(
      `- ${ref.name}: ${ref.relation}; [${ref.integrations.join(", ")}](../packages/health-codec/integration-catalog.json).`,
    );
  lines.push("");
}
lines.push("## Extended cloud/API candidates", "");
for (const group of backlog.extended_cloud_candidates) {
  const bound = new Set((group.implementation_refs ?? []).map((r) => r.name)),
    remaining = group.names.filter((n) => !bound.has(n));
  lines.push(
    `- **${group.category}:** ${remaining.join("; ") || "Existing subsets identified below;remaining access/model scope needs review"}. ${group.notes}`,
  );
  for (const ref of group.implementation_refs ?? [])
    lines.push(
      `  - ${ref.name}: existing subset in ${ref.integrations.join(", ")};see its catalog route/guide for account-history and access limits.`,
    );
}
lines.push(
  "",
  "## Approval-gated mainstays",
  "",
  ...backlog.deferred_mainstays.map((n) => "- " + n),
  "",
  "## Optional aggregators",
  "",
  backlog.optional_aggregators.map((x) => x.name).join("; ") +
    ". Each requires its own access/terms audit.",
  "",
  "## Acceptance work",
  "",
  ...backlog.existing_validation_gates.map((n) => "- " + n),
  "",
);
const result = lines
    .map((line) => line.replace(/,([A-Za-z])/g, ", $1"))
    .join("\n"),
  output = new URL("docs/health-codec-worklist.md", root);
if(priorityReport!==undefined){const target=new URL('docs/health-codec-priority-queue.md',root);if(process.argv.includes('--check'))assert.equal(await readFile(target,'utf8'),priorityReport,'Generated priority queue drift;run update-worklist.mjs');else await writeFile(target,priorityReport);}
if (process.argv.includes("--check"))
  assert.equal(
    await readFile(output, "utf8"),
    result,
    "Generated worklist drift;run update-worklist.mjs",
  );
else await writeFile(output, result);
console.log(
  JSON.stringify({
    integrationFolders: ids.size,
    inertCoreImports: imports,
    executionItems: backlog.execution_queue.length,
    marketGroups: backlog.remaining_market_groups.length,
    activePriority: plan?.active_priority,
    worklist: process.argv.includes("--check") ? "checked" : "generated",
  }),
);
