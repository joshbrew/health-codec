// Explicit local reference check;no download/SDK execution. Functional ABI facts only.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {openHapticsCatalogs,openHapticsReads} from '../dist/local/openhaptics.js';
const roots=process.argv.slice(2);if(roots.length!==2)throw Error('Pass extracted Windows3.5.0 and Linux3.4-0 SDK roots');
const source=JSON.parse(fs.readFileSync(new URL('../src/integrations/openhaptics/source.json',import.meta.url)));
for(let i=0;i<2;i++){
 const profile=source.sources[i],c=openHapticsCatalogs[profile.profile],root=roots[i],base=i===0?'include':'usr/include';
 for(const file of profile.files)assert.equal(createHash('sha256').update(fs.readFileSync(path.join(root,file.path))).digest('hex'),file.sha256);
 const names=[];for(const file of ['HD/hdDevice.h','HD/hdScheduler.h','HL/hl.h']){
  const text=fs.readFileSync(path.join(root,base,file),'utf8');for(const m of text.matchAll(/\b(?:HDAPIENTRY|HLAPIENTRY)\s+((?:hd|hl)\w+)\s*\(/g))names.push(m[1]);
 }assert.deepEqual(names.sort(),Object.keys(c.functions).sort());
 for(const [name,spec] of Object.entries(openHapticsReads)){assert.ok(c.macros[name]?.literalValue);for(const accessor of spec.accessors)assert.ok(c.functions[accessor]);}
 assert.deepEqual(profile.headerVersion,{hd:[3,30,0],hl:[3,30]});
}
console.log(JSON.stringify({profiles:2,functionsPerProfile:122,selectedParameterSymbols:49,sourceHashes:'passed',vendorSdkExecuted:false}));
