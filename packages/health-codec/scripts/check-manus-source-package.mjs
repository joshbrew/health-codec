import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const root=new URL('../../health-codec-manus/',import.meta.url);
const pkg=JSON.parse(await readFile(new URL('package.json',root),'utf8'));
assert.equal(pkg.name,'health-codec-manus');assert.equal(pkg.private,true);
for(const key of ['dependencies','optionalDependencies','peerDependencies','devDependencies'])assert.equal(Object.keys(pkg[key]??{}).length,0);
assert.equal(Object.keys(pkg.scripts).length,0);
const report=JSON.parse(process.platform==='win32'
 ?execFileSync('cmd.exe',['/d','/s','/c','npm pack --ignore-scripts --dry-run --json'],{cwd:root,encoding:'utf8',windowsHide:true})
 :execFileSync('npm',['pack','--ignore-scripts','--dry-run','--json'],{cwd:root,encoding:'utf8'}))[0];
const expected=['package.json','CMakeLists.txt','README.md','NOTICE','source.json',
 ...['value','service','haptics','sdk_api','sdk_values','sdk_backend','wire','gateway','sdk_gateway'].map(n=>'include/health_codec_manus/'+n+'.hpp'),
 ...['service','sdk_backend','linked_sdk','wire','wire_reader','gateway','sdk_gateway','main'].map(n=>'src/'+n+'.cpp'),'tests/owner_test.cpp'].sort();
assert.deepEqual(report.files.map(f=>f.path).sort(),expected);
for(const f of report.files){
 assert.ok(!/ManusSDK.*\.h$|\.(?:dll|lib|so|dylib|node|exe|obj|o|a|zip|tgz)$/i.test(f.path));
 const text=await readFile(new URL(f.path,root),'utf8');assert.ok(!/GCDC_[A-Za-z0-9][A-Za-z0-9._-]{20,}/.test(text));
}
const core=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
for(const key of ['dependencies','optionalDependencies','peerDependencies'])assert.ok(!core[key]?.['health-codec-manus']);
const result={package:pkg.name,files:report.files.length,sourceOnly:true,dependencies:0,installHooks:0,vendorSdkRedistributed:false,coreDependsOnBackend:false,published:false};
if(process.env.HEALTH_CODEC_MANUS_SOURCE_PACKAGE_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_MANUS_SOURCE_PACKAGE_EVIDENCE,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));
