import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {openHapticsReads} from '../../health-codec/dist/local/openhaptics.js';
const dir=new URL('../src/integrations/openhaptics/',import.meta.url);
const accessors=['hdGetBooleanv','hdGetIntegerv','hdGetFloatv','hdGetDoublev','hdGetLongv','hdGetString'];
const plan=Object.entries(openHapticsReads).map(([parameter,spec])=>({parameter,accessors:spec.accessors,lengths:spec.lengths,kind:spec.kind,profiles:'profiles'in spec?spec.profiles:['windows-3.5.0-x64','linux-3.4-0-amd64']}));
const include='// Generated selected getter facts;no vendor implementation. See generate-openhaptics-plan.mjs.\n'+plan.map(p=>`${p.profiles.length===1?'#if defined(_WIN32)\n':''}{${p.parameter},${p.accessors.reduce((m,a)=>m|(1<<accessors.indexOf(a)),0)},${p.lengths.reduce((m,n)=>m|(1<<n),0)}},${p.profiles.length===1?'\n#else\n{0,0,0},\n#endif':''}`).join('\n')+'\n';
const json=JSON.stringify(plan,null,2)+'\n';
const sha256=createHash('sha256').update(fs.readFileSync(new URL('monitor.h',dir))).update('\0').update(fs.readFileSync(new URL('monitor.cpp',dir))).update('\0').update(json).update('\0').update(include).digest('hex');
const contract='health-codec-openhaptics-monitor:1:'+sha256;
for(const [file,data] of [['read-plan.json',json],['read-plan.inc',include],['contract.json',JSON.stringify({schemaVersion:1,contract,sha256},null,2)+'\n'],['contract.inc',JSON.stringify(contract)+'\n']]){
 const path=new URL(file,dir);if(process.argv.includes('--check')){if(fs.readFileSync(path,'utf8')!==data)throw Error('Stale '+file);}else fs.writeFileSync(path,data);
}
console.log(JSON.stringify({parameters:plan.length,check:process.argv.includes('--check')}));
