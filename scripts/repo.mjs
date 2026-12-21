import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../', import.meta.url));
const core = 'health-codec';
const libraries = [core, 'health-codec-capacitor-ble', 'health-codec-native', 'health-codec-wear'];
const dir = name => resolve(root, 'packages', name);
function npm(name, args, capture = false) {
  console.log(name, ...args);
  return execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    cwd: dir(name), stdio: capture ? ['ignore','pipe','inherit'] : 'inherit',
    maxBuffer: 32 * 1024 * 1024, encoding: 'utf8'
  });
}
switch (process.argv[2]) {
  case 'setup':
    for (const name of ['dynamic-signal-filter', ...libraries, 'health-codec-node'])
      npm(name, ['ci','--no-audit','--no-fund']);
    break;
  case 'build':
    npm('dynamic-signal-filter', ['run','build:lib']);
    for (const name of libraries) npm(name, ['run','build']);
    break;
  case 'check':
    npm(core, ['run','check:integrations']);
    execFileSync(process.execPath, ['scripts/update-device-access.mjs','--check'], {cwd:dir(core), stdio:'inherit'});
    execFileSync(process.execPath, ['scripts/navigation.mjs','--check'], {cwd:root, stdio:'inherit'});
    execFileSync(process.execPath, ['scripts/check-guide-links.mjs'], {cwd:root, stdio:'inherit'});
    execFileSync(process.execPath, ['scripts/check-driver-examples.mjs'], {cwd:root, stdio:'inherit'});
    execFileSync(process.execPath, ['scripts/check-driver-streams.mjs'], {cwd:root, stdio:'inherit'});
    execFileSync(process.execPath, ['scripts/check-isolation.mjs'], {cwd:dir(core), stdio:'inherit'});
    break;
  case 'pack': {
    const output = resolve(root, 'release');
    mkdirSync(output,{recursive:true});
    const manifest = [];
    const names = readdirSync(resolve(root,'packages'),{withFileTypes:true})
      .filter(entry=>entry.isDirectory()).map(entry=>entry.name).sort();
    for (const name of names) {
      const pkg = JSON.parse(readFileSync(resolve(dir(name),'package.json'),'utf8'));
      const [report] = JSON.parse(npm(name,['pack','--json','--ignore-scripts','--pack-destination',output],true));
      const paths = new Set(report.files.map(f=>f.path));
      for (const target of Object.values(pkg.exports ?? {}).flatMap(e=>typeof e === 'string' ? [e] : Object.values(e))) {
        const path = target.slice(2);
        const [prefix,suffix] = path.split('*');
        assert(suffix === undefined ? paths.has(path) : [...paths].some(p=>p.startsWith(prefix)&&p.endsWith(suffix)), name+' missing '+path);
      }
      for (const path of paths) assert(!/(^|\/)(node_modules|\.local|\.temp|bridge-config\.js|service\.env|local\.properties)(\/|$)/.test(path),path);
      const {filename, integrity, size, version} = report;
      manifest.push({name, version, filename, integrity, size});
    }
    writeFileSync(resolve(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
    console.log(manifest.length,'packages in release/');
    break;
  }
  default: throw new Error('Choose setup, build, check or pack');
}
