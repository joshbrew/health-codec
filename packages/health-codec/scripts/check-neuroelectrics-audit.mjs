/** Offline route/source evidence audit. Vendor pages are hashed only when explicitly supplied;never fetched,imported or executed. */
import assert from 'node:assert/strict';
import {readFile,stat}from'node:fs/promises';
import{createHash}from'node:crypto';
import{resolve}from'node:path';
const core=new URL('../',import.meta.url),node=new URL('../../health-codec-node/',import.meta.url);
const read=async(base,path)=>JSON.parse(await readFile(new URL(path,base),'utf8'));
const audit=await read(core,'evidence/audits/neuroelectrics-final-audit.json');
assert.equal(audit.status,'implemented-selected-direct-baseline');
assert.equal(audit.completedSteps,3);assert.equal(audit.totalSteps,3);
const pkg=await read(core,'package.json'),nativePkg=await read(node,'package.json');
assert.equal(Object.keys(pkg.dependencies??{}).length,0);
assert.equal(audit.routes.length,4);
const manifest=await read(core,'src/integrations/neuroelectrics/integration.json');
const catalog=await read(core,'integration-catalog.json');
const entry=catalog.integrations.find(e=>e.id==='neuroelectrics');assert.ok(entry);
for(const route of audit.routes){
 assert.ok(route.common.length&&route.data&&route.clock&&route.resourceOwner);
 for(const [base,packageJson,entries]of[[core,pkg,route.coreEntries],[node,nativePkg,route.nodeEntries]]){
  for(const full of entries){
   const key='.'+full.slice(packageJson.name.length);const value=packageJson.exports[key];
   assert.ok(value?.types&&value.import,'Missing typed entry:'+full);
   assert.ok(manifest.routes.some(r=>r.entrypoints.includes(full)),'Missing route:'+full);
   assert.ok(entry.routes.some(r=>r.entrypoints.includes(full)),'Missing catalog route:'+full);
   for(const path of[value.types,value.import])assert.ok((await stat(new URL(path,base))).isFile());
  }
 }
}
for(const disposition of audit.dispositions){
 assert.ok(['implemented','specification_required','access_required','excluded_selected_baseline','separate_existing_route'].includes(disposition.status));
 assert.ok(disposition.reason&&disposition.nextRequirement&&disposition.sources.length);
}
assert.ok(audit.dispositions.some(e=>e.id==='nedf-stimulation-only'&&e.status==='excluded_selected_baseline'));
assert.ok(audit.dispositions.some(e=>e.id==='native-sdk'&&e.status==='access_required'));
assert.ok(audit.dispositions.some(e=>e.id==='matnic-wire'&&e.status==='specification_required'));
assert.ok(audit.dispositions.some(e=>e.id==='sdeeg'&&e.status==='specification_required'));
const oldAudits=['evidence/audits/neuroelectrics-tcp-audit.json','evidence/audits/neuroelectrics-lsl-audit.json','evidence/audits/neuroelectrics-nedf-audit.json'];
for(const path of oldAudits){const history=await read(core,path);assert.ok(history.validation.totalFocusedChecks>0);assert.equal(history.validation.physicalHardware,false);assert.equal(history.validation.optionalBackendsBundled,false);}
for(const path of audit.implementationRefs)assert.ok((await stat(new URL(path,core))).isFile(),path);
assert.equal(audit.validation.coreChecks,66);assert.equal(audit.validation.nodeChecks,13);
assert.equal(audit.validation.totalFocusedChecks,81);
let hashed=0;
if(process.argv.includes('--sources')){
 const at=process.argv.indexOf('--sources'),directory=process.argv[at+1];assert.ok(directory);
 for(const source of audit.sources){if(source.httpStatus!==200)continue;
  assert.ok(source.file&&!source.file.includes('/')&&!source.file.includes('\\'));
  const bytes=await readFile(resolve(directory,source.file));
  assert.equal(bytes.length,source.bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),source.sha256,source.url);hashed++;
 }
 assert.equal(hashed,7);
}
console.log(JSON.stringify({selectedSteps:'3/3',routes:audit.routes.length,typedCoreEntries:4,typedNodeEntries:3,dispositions:audit.dispositions.length,primarySourceRecords:audit.sources.length,hashedSourcePages:hashed,routePointers:'passed',vendorCodeExecuted:false,physicalHardware:false}));
