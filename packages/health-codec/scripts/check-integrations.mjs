import {readFile,readdir,stat} from 'node:fs/promises';
import {resolve,relative,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {deviceProfiles} from '../dist/local/devices/index.js';
import {workerProfileIds} from '../dist/local/devices/profile-loader.js';
const root=fileURLToPath(new URL('../',import.meta.url)),workspace=resolve(root,'../..'),base=resolve(root,'src/integrations');
const catalog=JSON.parse(await readFile(resolve(root,'integration-catalog.json'),'utf8')),ids=new Set(),summaries=[];
for(const entry of (await readdir(base,{withFileTypes:true})).filter(e=>e.isDirectory()).sort((a,b)=>a.name.localeCompare(b.name))){
  const folder=resolve(base,entry.name),meta=JSON.parse(await readFile(resolve(folder,'integration.json'),'utf8'));assert.equal(meta.schemaVersion,1);assert.equal(meta.id,entry.name);assert.ok(!ids.has(meta.id));ids.add(meta.id);
  const readme=await readFile(resolve(folder,'README.md'),'utf8');assert.ok(readme.includes('integration.json')&&readme.includes(meta.guide));
  const paths=[meta.guide,...meta.routes.flatMap(route=>route.sources),...meta.shared.map(s=>s.path),...(meta.commonHandles??[]).map(h=>h.source)];
  assert.ok(meta.routes.length>0);for(const route of meta.routes){assert.ok(['cloud','bluetooth','serial','native','native-history','file','codec'].includes(route.kind));assert.ok(route.status);assert.ok(route.sources.length);}
  for(const pointer of paths){assert.equal(typeof pointer,'string');assert.ok(!pointer.includes('://')&&!pointer.includes('\\'));const target=resolve(folder,pointer),scope=relative(workspace,target);assert.ok(scope&&!scope.startsWith('..')&&!scope.includes(':'));await stat(target);}
  for(const handle of meta.commonHandles??[]){
    assert.match(handle.name,/^[a-zA-Z][a-zA-Z0-9]*$/);
    const implementation=await readFile(resolve(folder,handle.source),'utf8');
    assert.ok(implementation.includes(`function ${handle.name}`),`Missing canonical factory: ${meta.id}/${handle.name}`);
    const packageName=handle.import.split('/')[0];
    assert.ok(['health-codec','health-codec-node','health-codec-zepp'].includes(packageName));
    const packageRoot=resolve(workspace,'packages',packageName);
    const definition=JSON.parse(await readFile(resolve(packageRoot,'package.json'),'utf8'));
    const subpath='./'+handle.import.slice(handle.import.indexOf('/')+1);
    assert.ok(definition.exports[subpath],`Missing public factory entry: ${handle.import}`);
  }
  if(deviceProfiles[meta.id]){const p=deviceProfiles[meta.id];assert.deepEqual(meta.profile,JSON.parse(JSON.stringify({id:p.id,bluetooth:p.ble??null,serial:p.serial??null,reads:p.reads??null,startStopCommands:!!p.commands})));await stat(resolve(folder,'profile.ts'));}
  summaries.push({id:meta.id,name:meta.name,folder:`src/integrations/${meta.id}`,routes:meta.routes.map(r=>({kind:r.kind,status:r.status,entrypoints:r.entrypoints}))});
}
assert.deepEqual([...Object.keys(deviceProfiles)].filter(id=>!ids.has(id)),[],'Every registered device needs its own folder');
assert.deepEqual([...workerProfileIds].sort(),Object.keys(deviceProfiles).sort(),'Worker decoder inventory must match the synchronous registry');
for (const id of workerProfileIds) await stat(resolve(root,'dist/integrations',id,'profile.js'));
// Locale-independent ordering keeps generated metadata reproducible on every platform.
assert.deepEqual(catalog.integrations.slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0),summaries.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0));
const pkg=JSON.parse(await readFile(resolve(root,'package.json'),'utf8'));let imports=0;
for(const entry of Object.values(pkg.exports)){if(entry.types)await stat(resolve(root,entry.types));if(entry.import){await stat(resolve(root,entry.import));if(entry.import.endsWith('.js')&&!entry.import.startsWith('./dist/workers/')){await import(pathToFileURL(resolve(root,entry.import)));imports++;}}}
for(const item of summaries)for(const route of item.routes)for(const entry of route.entrypoints)if(entry==='health-codec'||entry.startsWith('health-codec/'))assert.ok(pkg.exports[entry==='health-codec'?'.':'./'+entry.slice('health-codec/'.length)],`Missing public import: ${entry}`);
console.log(JSON.stringify({integrationFolders:ids.size,registeredProfiles:Object.keys(deviceProfiles).length,inertPublicImports:imports,pointers:'valid',runtimeDependencies:0}));
