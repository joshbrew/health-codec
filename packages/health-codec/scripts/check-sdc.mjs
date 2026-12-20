/** Offline SDC model/source/implementation/icon checks;no SDK or network. */
import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),hash=b=>createHash('sha256').update(b).digest('hex'),e=JSON.parse(await readFile(new URL('evidence/coverage/sdc-coverage.json',root),'utf8'));
for(const f of [...e.implementationFiles,...e.sourceAudit.bundled])assert.equal(hash(await readFile(new URL(f.path,root))),f.sha256,f.path);
assert.equal(hash(await readFile(new URL(e.sourceAudit.syntheticMdib.fixture,root))),e.sourceAudit.syntheticMdib.sha256);
const m=JSON.parse(await readFile(new URL('src/integrations/sdc/schema/model.json',root),'utf8'));
assert.equal(Object.keys(m.types).length,255);assert.equal(Object.values(m.types).filter(t=>t.kind==='complex').length,204);assert.equal(Object.keys(m.elements).filter(k=>k.startsWith('msg:')).length,54);
for(const [file,sha]of Object.entries(m.hashes))assert.equal(hash(await readFile(new URL('src/integrations/sdc/schema/'+file,root))),sha);
const icons=JSON.parse(await readFile(new URL('assets/icons/source-manifest.json',root),'utf8'));for(const i of icons)assert.equal(hash(await readFile(new URL('assets/icons/'+i.file,root))),i.sha256,i.file);
console.log(JSON.stringify({types:255,complex:204,messageRoots:54,implementationDigests:e.implementationFiles.length,sourceDigests:e.sourceAudit.bundled.length,icons:icons.length,runtimeDependencies:0,networkRequests:0}));
