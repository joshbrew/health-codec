import { driverReference, referenceMarker } from './driver-reference.mjs';
import { chapterBody, guideNavigation } from './guide-navigation.mjs';
import { driverGuide } from './driver-guides.mjs';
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
for(const row of read(resolve(core,'docs/reference/SUPPORT.md')).split('\n')) {
  const match = row.replace('](../../src/integrations/', '](src/integrations/').match(/^\| \[(.+?)\]\(src\/integrations\/([^/]+)\/README.md\).*? \| (.*?) \| (.*?) \|$/);
  if(match) summary.set(match[2],{title:match[1],path:match[3],limits:match[4]});
}
const packageDirs = readdirSync(resolve(root,'packages'),{withFileTypes:true}).filter(e=>e.isDirectory());
const packages = new Map(packageDirs.map(({name})=>[name,json(resolve(root,'packages',name,'package.json'))]));
const records = catalog.map(({id})=>json(resolve(drivers,id,'integration.json')));
const byId = new Map(records.map(m=>[m.id,m]));
const slug = title => title.toLowerCase().replaceAll(' ','-');
const unique = values => [...new Set(values)];
const nav = ['# Driver directory',
  'Search for a device or a measurement with Ctrl+F or Cmd+F. Check **What you need** before you install anything. Open a name to see the code, including how to stop reading. Each implemented driver ends with an API reference and TypeScript examples.',
  'A **live** connection follows a device as it sends data. A **synced** record appears after another app uploads it. A **file** can replay recorded samples and stops at the end. A **decoder** needs your app or firmware to send it bytes.',
  '[Application examples](../../examples/README.md) · [Shared API and driver settings](../../examples/README.md#what-changes-when-you-switch-devices) · [All guides](../../docs/README.md)',
  'Choose a family below or use the [support table](../../docs/reference/SUPPORT.md) to compare validation and access limits. [Recipes](../../docs/start/RECIPES.md) · [Installation](../../docs/start/BACKENDS.md) · [Typed methods](../../docs/reference/DEVICE-ACCESS-COVERAGE.md)',
  Object.keys(sections).map(s=>'['+s+'](#'+slug(s)+')').join(' · ')];
const begin = '<!-- generated overview -->', end = '<!-- end overview -->';
const guideMarker = '<!-- generated driver guide -->';
const recipes = {brainflow:'native-brainflow-board',lsl:'native-lsl-inlet',zepp:'zepp-watch-to-google-drive-and-sheets','apple-health':'healthkit-or-health-connect-history','health-connect':'healthkit-or-health-connect-history','wear-os':'wear-os-and-optional-samsung-sensors',fhir:'clinic-or-hospital-fhir-records','bluetooth-standard':'browser-bluetooth-heart-rate-strap'};
for (const [section,ids] of Object.entries(sections)) {
  const rows = ['| Device or service | What you can do | What you need | Packages |','| --- | --- | --- | --- |'];
  for(const id of [...ids].sort()) {
    const m=byId.get(id), facts=summary.get(id);
    assert(facts,'Missing docs/reference/SUPPORT.md entry for '+id);
    const name=facts.title.replace(/^[a-z]/,c=>c.toUpperCase());
    const imports=unique([...m.routes.flatMap(r=>r.entrypoints),...(m.commonHandles??[]).map(h=>h.import)]);
    const owners=unique(imports.map(i=>i.split('/')[0]));
    for(const entry of imports) {
      const [pkg,...path]=entry.split('/');
      assert(packages.get(pkg)?.exports[path.length?'./'+path.join('/'):'.'],id+' unknown import '+entry);
    }
    const {task, needs} = m.quickStart ?? {};
    assert(task && needs && !/[|\n]/.test(task+needs), id+' needs a short task and setup instructions');
    const packagesNeeded = owners.map(n=>n.replace('health-codec-node','Node').replace('health-codec-zepp','Zepp').replace('health-codec','Core'));
    if (owners.length && !packagesNeeded.includes('Core')) packagesNeeded.unshift('Core');
    rows.push('| ['+name+']('+id+'/README.md) | '+task+' | '+needs+' | '+(packagesNeeded.join(', ')||'Access only')+' |');
    const file=resolve(drivers,id,'README.md');
    const current=read(file).split(referenceMarker)[0].split(guideMarker)[0];
    const notes=(current.includes(end)?current.split(end)[1]:current.slice(current.indexOf('\n')+1)).trim();
    const rebase = (text, chapter) => text.replace(/(\]\(|src=")(?![a-z]+:|#|\/)([^)"\s#?]+)/gi,
      (_, open, path) => open + relative(dirname(file), resolve(dirname(chapter),path)).split(sep).join('/'));
    const reference = driverReference(m, (entry, label='Type declarations')=>{
      const [pkg,...path]=entry.split('/');
      const types=packages.get(pkg)?.exports[path.length?'./'+path.join('/'):'.']?.types;
      assert(types,id+' missing types for '+entry);
      const target=resolve(root,'packages',pkg,types);
      assert(existsSync(target),target);
      return '['+label+']('+relative(dirname(file),target).split(sep).join('/')+')';
    });
    const resources = Object.entries(m.resources ?? {}).map(([label,href])=>{
      const url = new URL(href);
      assert(url.protocol === 'https:' && !url.username && !url.password &&
        !/[\s()<>]/.test(href) && label.trim(), id+' invalid resource link');
      return '['+label+']('+href+')';
    });
    assert(resources.length,id+' needs a product, SDK or protocol reference');
    const info=['# '+name,begin,
      '[All drivers](../README.md) / ['+section+'](../README.md#'+slug(section)+') · [Detailed guide]('+m.guide+')'+
        (reference?' · [API reference and types](#api-reference-and-types)':'')+
        (recipes[id]?' · [Example](../../../docs/start/RECIPES.md#'+recipes[id]+')':''),
      '**'+task+'.** '+needs,
      '**External resources** · '+resources.join(' · '),
      '<details>\n<summary>Supported formats and testing limits</summary>\n\n'+facts.path+'\n\n'+facts.limits+'\n\n[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)\n\n</details>'];
    info.push(driverGuide(m));
    if (!m.commonHandles?.length && imports.length) info.push('Entry points · '+imports.map(s=>'`'+s+'`').join(' · '));
    const ble=m.profile?.bluetooth, serial=m.profile?.serial;
    if(serial) info.push('Serial profile `'+id+'` · '+serial.baudRate+' baud · `'+serial.framing+'` framing');
    if(ble?.streams) info.push('Bluetooth streams · '+Object.keys(ble.streams).map(k=>'`'+k+'`').join(', '));
    info.push(end,notes);
    // Keep handwritten notes between the markers. Render a full, driver-specific
    // guide from its canonical chapter without duplicating shared tutorials.
    if (['lsl','brainflow','apple-health','health-connect'].includes(id)) {
      const recipe = read(resolve(core,'docs/start/RECIPES.md')).split(/^### /m).find(part=>slug(part.split('\n')[0])===recipes[id]);
      assert(recipe,'Missing recipe for '+id);
      info.push(guideMarker,'## '+rebase(recipe.trim(), resolve(core,'docs/start/RECIPES.md')).replace('](#brainflow-model-profiles)','](../../../docs/reference/SUPPORT.md#brainflow-model-profiles)'));
    } else if (records.filter(r=>r.guide===m.guide).length===1 || id==='google-health') {
      const guide=resolve(dirname(file),m.guide);
      const body=rebase(chapterBody(read(guide)).trim().replace(/^# /,'## '), guide);
      info.push(guideMarker,body);
    }
    if(!m.commonHandles?.length&&['pipeline','protocol'].includes(m.access.kind)){
      assert(info.includes(guideMarker),id);
      info.push('## Cleanup',m.access.kind==='pipeline'
        ? 'Finish pending writes before saving the sync position. Stop any scheduled jobs you started and close the store or file reader you opened.'
        : 'Finish or cancel pending reads. Release any session, listener or transport your app opened. A standalone message parser has no connection to close.');
    }
    if(reference) info.push(reference,'[Back to '+section+'](../README.md#'+slug(section)+') · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)');
    render(file,info.join('\n\n'));
  }
  nav.push('## '+section,rows.join('\n'),'[Back to categories](#driver-directory)');
}
render(resolve(drivers,'README.md'),nav.join('\n\n'));
const docs = resolve(core, 'docs');
const topics = {
  start: 'Getting started',
  api: 'Device API, streaming and servers',
  processing: 'Signal processing',
  wearables: 'Watches and rings',
  'health-services': 'Health stores and fitness accounts',
  sensors: 'Bluetooth and sensor boards',
  eeg: 'EEG and brain interfaces',
  biofeedback: 'Biosignals and biofeedback',
  optical: 'Optical sensors and NIRS',
  motion: 'Gaze and movement',
  'home-health': 'Home health and sleep',
  'home-health/viatom': 'Wellue and Viatom',
  clinical: 'Clinical and laboratory systems',
  imaging: 'Imaging and ultrasound',
  files: 'Files and playback',
  environment: 'Environment and home automation',
  haptics: 'Haptics and input devices',
  reference: 'Coverage and access requirements',
};
const guides = readdirSync(docs, { recursive: true })
  .map(p => p.split(sep).join('/')).filter(p => p.endsWith('.md') && p !== 'README.md').sort();
const owners = new Map();
for (const m of records) {
  const file = resolve(drivers,m.id,m.guide);
  if (!owners.has(file)) owners.set(file, []);
  owners.get(file).push(m);
}
for (const p of guides) {
  // The access index is generated by update-device-access.mjs.
  if (p === 'reference/DEVICE-ACCESS-COVERAGE.md') continue;
  const file = resolve(docs,p);
  render(file,guideNavigation(file,read(file),core,owners.get(file) ?? [],summary));
}
const browse = [
  '# Guides',
  '**New here?** [Read three heart rate samples](start/QUICKSTART.md) with [Node.js](https://nodejs.org/en/download). No device or account needed.',
  ['| What are you trying to do? | Where to go |',
   '| --- | --- |',
   '| Find a product, driver or SDK | [Browse by device](../src/integrations/README.md) · [Check support](reference/SUPPORT.md) |',
   '| Set up an app | [Install packages](start/BACKENDS.md) · [Connect a device](api/DEVICE-ACCESS.md) |',
   '| Subscribe, collect batches or save readings | [Live data](api/RECORDING.md) · [Examples](../examples/README.md) |',
   '| Read synced data | [Cloud accounts](api/CLOUD.md) · [Phone records](api/HEALTH-ORIGINS.md) |',
   '| Connect a board or server | [LSL and BrainFlow](api/BRIDGES.md) · [Server demo](api/SERVER.md) |',
   '| Look up a method or type | [API reference](api/API.md) · [Driver imports](reference/DEVICE-ACCESS-COVERAGE.md) · [Recipes](start/RECIPES.md) |'].join('\n'),
  '## All topics',
];
for (const [topic, title] of Object.entries(topics)) {
  const pages = guides.filter(p => p.startsWith(topic + '/') &&
    (topic !== 'home-health' || !p.startsWith('home-health/viatom/')));
  assert(pages.length, 'Empty topic ' + topic);
  const links = pages.map(p => {
    const heading = read(resolve(docs,p)).match(/^# (.+)$/m)?.[1];
    const label = (heading ?? p.split('/').at(-1).slice(0,-3)).replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[\[\]]/g, '').trim();
    return '- [' + label + '](' + p + ')';
  });
  browse.push('<details>\n<summary>' + title + ' (' + pages.length + ')</summary>\n\n' +
    links.join('\n') + '\n\n</details>');
}
for (const guide of guides) assert(browse.some(b => b.includes('](' + guide + ')')), guide);
render(resolve(docs,'README.md'), browse.join('\n\n'));
const hosts = resolve(root,'packages/health-codec-node/src/integrations');
const hostRows = readdirSync(hosts,{withFileTypes:true}).filter(e=>e.isDirectory()).map(({name})=>{
  assert(byId.has(name),'Unlisted Node host '+name);
  return '| ['+name+']('+name+'/) | [Setup and API](../../../health-codec/src/integrations/'+name+'/README.md) |';
});
render(resolve(hosts,'README.md'),['# Node drivers','','[Node package](../../README.md) · [All drivers](../../../health-codec/src/integrations/README.md)','','| Implementation | Driver guide |','| --- | --- |',...hostRows].join('\n'));
console.log(records.length,'driver pages across',Object.keys(sections).length,'categories');
