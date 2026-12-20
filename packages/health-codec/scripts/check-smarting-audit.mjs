/** Offline final source/route audit;vendor pages are hashed only if supplied,never fetched or executed. */
import assert from'node:assert/strict';import{readFile,stat}from'node:fs/promises';import{createHash}from'node:crypto';import{resolve}from'node:path';
const core=new URL('../',import.meta.url),node=new URL('../../health-codec-node/',import.meta.url),read=async(base,path)=>JSON.parse(await readFile(new URL(path,base),'utf8'));
const audit=await read(core,'evidence/audits/smarting-final-audit.json'),pkg=await read(core,'package.json'),nativePkg=await read(node,'package.json');
assert.equal(audit.status,'implemented-selected-direct-baseline');assert.equal(audit.completedSteps,3);assert.equal(audit.totalSteps,3);assert.equal(audit.validation.totalFocusedChecks,39);assert.equal(Object.keys(pkg.dependencies??{}).length,0);
const manifest=await read(core,'src/integrations/smarting/integration.json'),catalog=await read(core,'integration-catalog.json'),entry=catalog.integrations.find(e=>e.id==='smarting');assert.ok(entry);
const coreImports=new Set(),nativeImports=new Set();
for(const route of audit.routes){assert.ok(route.access.length&&route.data&&route.clock&&route.resourceOwner);for(const[base,packageJson,entries,unique]of[[core,pkg,route.coreEntries,coreImports],[node,nativePkg,route.nodeEntries,nativeImports]])for(const full of entries){unique.add(full);const key='.'+full.slice(packageJson.name.length),value=packageJson.exports[key];assert.ok(value?.types&&value.import,'Missing typed entry:'+full);assert.ok(manifest.routes.some(r=>r.entrypoints.includes(full)));assert.ok(entry.routes.some(r=>r.entrypoints.includes(full)));for(const path of[value.types,value.import])assert.ok((await stat(new URL(path,base))).isFile());}}
assert.equal(audit.routes.length,4);assert.equal(coreImports.size,4);assert.equal(nativeImports.size,1);
for(const disposition of audit.dispositions){assert.ok(['implemented','access_required','specification_required','separate_existing_route','explicit_limit'].includes(disposition.status));assert.ok(disposition.reason&&disposition.nextRequirement&&disposition.sources.length);}
assert.ok(audit.dispositions.some(d=>d.id==='native-sdk'&&d.status==='access_required'));assert.ok(audit.dispositions.some(d=>d.id==='radio-frames'&&d.status==='specification_required'));assert.ok(audit.dispositions.some(d=>d.id==='stored-vendor-status'&&d.status==='specification_required'));
for(const model of audit.models){assert.equal(model.acceptance,'not-physically-accepted');assert.ok(model.source&&model.boundary);}
assert.equal(audit.models.length,6);
assert.equal(audit.browserProof.outputs.string.codes[4],'\u03b1\0\u{1f642}','Saved UTF8/NUL browser evidence must match the actual tested code');
assert.equal(audit.browserProof.contradictoryNameRejected,true);
assert.ok(Object.values(audit.nativeLslProof.profiles).every(p=>p.nativeChannelNameVerified));
for(const path of audit.implementationRefs)assert.ok((await stat(new URL(path,core))).isFile(),path);
const historical=await read(core,'evidence/audits/smarting-step2-audit.json');assert.equal(historical.validation.totalFocusedChecks,36);assert.equal(historical.validation.vendorSdkLoaded,false);
let hashed=0;
if(process.argv.includes('--sources')){const directory=process.argv[process.argv.indexOf('--sources')+1];assert.ok(directory);for(const source of audit.sources){assert.ok(source.file&&!/[\\/]/.test(source.file));const bytes=await readFile(resolve(directory,source.file));assert.equal(bytes.length,source.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),source.sha256,source.url);hashed++;}assert.equal(hashed,6);}
let mirrors=0;
if(process.argv.includes('--work-state')){
 const workspace=new URL('../../',core),paths=['docs/health-codec-integration-backlog.json','docs/device-coverage-inventory.json','docs/device-api-progress.json','docs/health-codec-typed-unified-progress.json'];
 const docs=await Promise.all(paths.map(p=>read(workspace,p))),work=docs[0].smarting_direct_work;
 assert.equal(work.status,'implemented');assert.equal(work.completedSteps,3);
 for(const document of docs)assert.deepEqual(document.smarting_direct_work,work);
 const coverage=await read(core,'evidence/coverage/smarting-coverage.json');assert.deepEqual(coverage.directWork,work);mirrors=5;
 assert.equal(work.nativeMarkers.browserProof.outputs.string.codes[4],'\u03b1\0\u{1f642}');
 const queue=docs[0].priority_plan.priorities.find(p=>p.number===6).targets;
 assert.ok(queue.findIndex(t=>t.id==='procomp')>queue.findIndex(t=>t.id==='smarting'),'Historical SMARTING completion precedes the ProComp follow-up;the active target may advance');
}
console.log(JSON.stringify({selectedSteps:'3/3',routeGroups:audit.routes.length,typedCoreImports:coreImports.size,typedNodeImports:nativeImports.size,modelScopeRecords:audit.models.length,scopeDispositions:audit.dispositions.length,sourceRecords:audit.sources.length,hashedSourcePages:hashed,workStateMirrors:mirrors,unicodeEvidence:'exact',routePointers:'passed',vendorCodeExecuted:false,physicalHardware:false}));
