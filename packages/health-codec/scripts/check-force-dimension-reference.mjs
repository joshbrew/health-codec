// Optional development check against the user's independently obtained SDK;no auto-download.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {forceDimensionFunctions as functions,forceDimensionReads as reads} from '../dist/local/force-dimension.js';
if(!process.argv[2])throw Error('Pass SDK3.17.7 root');
const sdk=path.resolve(process.argv[2]),source=JSON.parse(fs.readFileSync(new URL('../src/integrations/force-dimension/source.json',import.meta.url)));
for(const s of source.sources)assert.equal(createHash('sha256').update(fs.readFileSync(path.join(sdk,s.path))).digest('hex'),s.sha256);
const clean=s=>s.replace(/<[^>]*>/g,' ').replace(/&#160;|&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
for(const lib of ['dhd','drd']){
 const header=fs.readFileSync(path.join(sdk,`include/${lib}c.h`),'utf8');
 const names=[...header.matchAll(/__SDK\s+((?:dhd|drd)\w+)\s*\(/g)].map(m=>m[1]);
 assert.deepEqual(names,Object.keys(functions).filter(n=>functions[n].library===lib));
 const html=fs.readFileSync(path.join(sdk,`doc/${lib}/${lib}c_8h.html`),'utf8');
 for(const [name,spec] of Object.entries(reads).filter(([name])=>name.startsWith(lib))){
  const block=html.split('<h2 class="memtitle">').slice(1).find(p=>p.includes(name+'()</h2>'));assert.ok(block,name);
  const returns=clean(block.match(/<dl class="section return">([\s\S]*?)<\/dl>/)?.[1]??'');
  assert.ok(returns.includes('0')&&returns.includes('-1'),name);assert.equal(returns.includes('DHD_TIMEGUARD'),spec.timeguard,name);
  // Header output parameter names must exactly match every selected receipt field.
  const fields=functions[name].parameters.filter(p=>/\*|\[/.test(p)).map(p=>p.match(/(\w+)\s*(?:\[.*)?$/)[1]);
  assert.deepEqual(Object.keys(spec.fields),fields,name);
 }
}
console.log(JSON.stringify({sdk:'3.17.7',headerSymbols:233,manualReadReturnContracts:23,sourceHashes:'passed',vendorRuntimeExecuted:false}));
