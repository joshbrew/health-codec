import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
const workspace=new URL('../../../',import.meta.url),root=new URL('../',import.meta.url);
const backlog=JSON.parse(await readFile(new URL('docs/health-codec-integration-backlog.json',workspace),'utf8'));
const audit=backlog.ultrasound_candidate_audit;
assert.equal(audit.candidate_count,audit.candidates.length);
assert.equal(new Set(audit.candidates.map(c=>c.id)).size,audit.candidate_count);
for(const c of audit.candidates){
  assert.equal(typeof c.implemented,'boolean');assert.equal(c.physical_acceptance,false);
  if(c.implemented)assert.ok(c.implementation_refs?.length&&c.completed_steps===c.total_steps);
  if(c.completed_steps)assert.ok(c.implementation_refs?.length&&c.work_ref);
  for(const key of ['id','name','category','status','candidate_route','first_implementation','remaining_requirement'])assert.ok(typeof c[key]==='string'&&c[key].length);
  assert.ok(c.evidence.length);for(const e of c.evidence)assert.equal(new URL(e.url).protocol,'https:');
}
for(const name of ['device-coverage-inventory','device-api-progress','health-codec-typed-unified-progress'])
  assert.deepEqual(JSON.parse(await readFile(new URL(`docs/${name}.json`,workspace),'utf8')).ultrasound_candidate_audit,audit);
const completed=audit.candidates.filter(c=>c.implemented).length,underway=audit.candidates.filter(c=>!c.implemented&&c.total_steps&&c.implementation_status==='in_progress').length;
const activeId=backlog.priority_plan.priorities.find(p=>p.number===9)?.targets.find(t=>t.id==='ultrasound-exporters')?.active_candidate;
const activeCandidate=audit.candidates.find(c=>c.id===activeId);
const lines=['# Ultrasound integration candidates','',`Reviewed ${audit.reviewed_at}. **${audit.candidate_count} candidates**: ${completed} selected implementations complete,${underway} underway;the others remain researched/access-gated. Source of truth: \`docs/health-codec-integration-backlog.json#ultrasound_candidate_audit\`. These expand priority 9 / ultrasound exporters;the numbered queue governs execution order.`,'',
 'Focused ultrasound data,planning/simulation,and energy-delivery commands have distinct contracts. The initial integration targets are observational device status,full native data and session/calibration logs. Importing or connecting must never implicitly arm or transmit.','',
 '| Candidate | Route / first implementation | Access status / next requirement |','| --- | --- | --- |'];
for(const c of audit.candidates){
 const sources=c.evidence.map((e,i)=>`[source ${i+1}](${e.url})`).join(', ');
 lines.push(`| **${c.name}** (${c.category}) | ${c.candidate_route}. First: ${c.first_implementation}. ${sources} | **${c.status}**.${c.total_steps?' '+(c.implementation_status==='partial_gated'?'Selected scope/audit':'Implementation')+' **'+c.completed_steps+'/'+c.total_steps+'**.':''} ${c.remaining_requirement}. |`);
}
lines.push('','## Available foundations','',...audit.existing_routes.map(x=>`- [${x.name}](${basename(x.guide)}): ${x.scope}.`),'','## Integration rules','',...audit.implementation_rules.map(x=>'- '+x+'.'),'',`Next named candidate: ${activeCandidate?.completed_steps===activeCandidate?.total_steps?'none (selected scopes audited;other routes remain access-gated)':activeCandidate?.name??'none'}. Each row records its exact implemented scope and remaining contract. SDK,planning and Slicer/desktop components keep separate dependency/version/license boundaries;source/codec progress does not install an SDK. Licensed and focused vendor systems retain their own explicit gates.`,'');
let packaged=lines.join('\n'),repo=packaged;
for(const x of audit.existing_routes)repo=repo.replace(`](${basename(x.guide)})`,`](../${x.guide})`);
for(const [url,text]of [[new URL('docs/imaging/ULTRASOUND.md',root),packaged],[new URL(audit.guide,workspace),repo]]){
 if(process.argv.includes('--check'))assert.ok((await readFile(url,'utf8')).replace(/\r\n/g,'\n')===text,`Stale candidate report: ${url.pathname}`);
 else await writeFile(url,text);
}
console.log(JSON.stringify({ultrasoundCandidates:audit.candidate_count,implemented:completed,underway,mirrors:'matched',reports:process.argv.includes('--check')?'checked':'generated'}));
