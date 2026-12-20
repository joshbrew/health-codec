import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, relative, dirname, sep } from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../',import.meta.url));
const core = resolve(root,'packages/health-codec');
const drivers = resolve(core,'src/integrations');
const read = p => readFileSync(p,'utf8').replaceAll('\r\n','\n');
const json = p => JSON.parse(read(p));
const check = process.argv.includes('--check');
function render(file, content) {
  const output = content.trim()+'\n';
  if (!existsSync(file) || read(file)!==output) {
    assert(!check,'Run npm run docs to update '+relative(root,file));
    writeFileSync(file,output);
  }
}
const sections = json(resolve(root,'scripts/categories.json'));
const catalog = json(resolve(core,'integration-catalog.json')).integrations;
const listed = Object.values(sections).flat();
assert.deepEqual(listed.sort(),catalog.map(i=>i.id).sort(),'Each driver needs one category');
const summary = new Map();
for(const row of read(resolve(core,'SUPPORT.md')).split('\n')) {
  const match = row.match(/^\| \[(.+?)\]\(src\/integrations\/([^/]+)\/README.md\).*? \| (.*?) \| (.*?) \|$/);
  if(match) summary.set(match[2],{title:match[1],path:match[3],limits:match[4]});
}
const packageDirs = readdirSync(resolve(root,'packages'),{withFileTypes:true}).filter(e=>e.isDirectory());
const packages = new Map(packageDirs.map(({name})=>[name,json(resolve(root,'packages',name,'package.json'))]));
const records = catalog.map(({id})=>json(resolve(drivers,id,'integration.json')));
const byId = new Map(records.map(m=>[m.id,m]));
const slug = title => title.toLowerCase().replaceAll(' ','-');
const unique = values => [...new Set(values)];
const nav = ['# Driver directory',
  'Choose a family below or use the [support table](../../SUPPORT.md) to compare validation and access limits. [Recipes](../../RECIPES.md) · [Installation](../../BACKENDS.md) · [Typed methods](../../DEVICE-ACCESS-COVERAGE.md)',
  Object.keys(sections).map(s=>'['+s+'](#'+slug(s)+')').join(' · ')];
const begin = '<!-- generated overview -->', end = '<!-- end overview -->';
const guideMarker = '<!-- generated driver guide -->';
const labels = {bluetooth:'Bluetooth',serial:'Serial',native:'Native',cloud:'Cloud',file:'Files',codec:'Codec','native-history':'Health store'};
const recipes = {brainflow:'native-brainflow-board',lsl:'native-lsl-inlet',zepp:'zepp-watch-to-google-drive-and-sheets','apple-health':'healthkit-or-health-connect-history','health-connect':'healthkit-or-health-connect-history','wear-os':'wear-os-and-optional-samsung-sensors',fhir:'clinic-or-hospital-fhir-records','bluetooth-standard':'browser-bluetooth-heart-rate-strap'};
for (const [section,ids] of Object.entries(sections)) {
  const rows = ['| Driver | Pathways | Packages |','| --- | --- | --- |'];
  for(const id of [...ids].sort()) {
    const m=byId.get(id), facts=summary.get(id);
    assert(facts,'Missing SUPPORT.md entry for '+id);
    const name=facts.title.replace(/^[a-z]/,c=>c.toUpperCase());
    const imports=unique([...m.routes.flatMap(r=>r.entrypoints),...(m.commonHandles??[]).map(h=>h.import)]);
    const owners=unique(imports.map(i=>i.split('/')[0]));
    for(const entry of imports) {
      const [pkg,...path]=entry.split('/');
      assert(packages.get(pkg)?.exports[path.length?'./'+path.join('/'):'.'],id+' unknown import '+entry);
    }
    const kinds=unique(m.routes.filter(r=>r.entrypoints.length).map(r=>labels[r.kind]));
    rows.push('| ['+name+']('+id+'/README.md) | '+(kinds.join(', ')||'Access notes only')+' | '+(owners.map(n=>n.replace('health-codec-node','Node').replace('health-codec-zepp','Zepp').replace('health-codec','Core')).join(', ')||'—')+' |');
    const file=resolve(drivers,id,'README.md');
    const current=read(file).split(guideMarker)[0];
    const notes=(current.includes(end)?current.split(end)[1]:current.slice(current.indexOf('\n')+1)).trim();
    const info=['# '+name,begin,'[Driver directory](../README.md#'+slug(section)+') · [Guide]('+m.guide+') · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)'+(recipes[id]?' · [Example](../../../RECIPES.md#'+recipes[id]+')':''),
      '**'+facts.path+'**',facts.limits];
    const handles=unique((m.commonHandles??[]).map(h=>'import { '+h.name+' } from '+JSON.stringify(h.import)));
    if(handles.length) {
      info.push('[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)');
      const code='~~~js\n'+handles.join('\n')+'\n~~~';
      info.push(handles.length>5?'<details>\n<summary>Show all '+handles.length+' factory imports</summary>\n\n'+code+'\n\n</details>':code);
    } else if (imports.length) info.push('Entry points · '+imports.map(s=>'`'+s+'`').join(' · '));
    const ble=m.profile?.bluetooth, serial=m.profile?.serial;
    if(serial) info.push('Serial profile `'+id+'` · '+serial.baudRate+' baud · `'+serial.framing+'` framing');
    if(ble?.streams) info.push('Bluetooth streams · '+Object.keys(ble.streams).map(k=>'`'+k+'`').join(', '));
    info.push(end,notes);
    // Keep handwritten notes between the markers. Render a full, driver-specific
    // guide from its canonical chapter without duplicating shared tutorials.
    if (['lsl','brainflow','apple-health','health-connect'].includes(id)) {
      const recipe = read(resolve(core,'RECIPES.md')).split(/^### /m).find(part=>slug(part.split('\n')[0])===recipes[id]);
      assert(recipe,'Missing recipe for '+id);
      info.push(guideMarker,'## '+recipe.trim().replace(/\]\((?![a-z]+:|#)/gi,'](../../../').replace('](#brainflow-model-profiles)','](../../../SUPPORT.md#brainflow-model-profiles)'));
    } else if (records.filter(r=>r.guide===m.guide).length===1 || id==='google-health') {
      const guide=resolve(dirname(file),m.guide);
      const body=read(guide).trim().replace(/^# /,'## ')
        .replace(/(\]\(|src=")(?![a-z]+:|#|\/)([^)"\s]+)/gi,(_,open,path)=>open+m.guide.slice(0,m.guide.lastIndexOf('/')+1)+path);
      info.push(guideMarker,body);
    }
    render(file,info.join('\n\n'));
  }
  nav.push('## '+section,rows.join('\n'));
}
render(resolve(drivers,'README.md'),nav.join('\n\n'));
const hosts = resolve(root,'packages/health-codec-node/src/integrations');
const hostRows = readdirSync(hosts,{withFileTypes:true}).filter(e=>e.isDirectory()).map(({name})=>{
  assert(byId.has(name),'Unlisted Node host '+name);
  return '| ['+name+']('+name+'/) | [Setup and API](../../../health-codec/src/integrations/'+name+'/README.md) |';
});
render(resolve(hosts,'README.md'),['# Node drivers','','[Node package](../../README.md) · [All drivers](../../../health-codec/src/integrations/README.md)','','| Implementation | Driver guide |','| --- | --- |',...hostRows].join('\n'));
console.log(records.length,'driver pages across',Object.keys(sections).length,'categories');
