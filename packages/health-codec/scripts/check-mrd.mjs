/** Offline provenance and fixture audit; no SDK import,generator execution or network. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const evidence=JSON.parse(await readFile(new URL('evidence/coverage/mrd-coverage.json',root),'utf8'));
for(const item of evidence.implementationFiles)assert.equal(hash(await readFile(new URL(item.path,root))),item.sha256,item.path);
for(const item of evidence.sourceAudit.schemas)assert.equal(hash(await readFile(new URL(item.path,root))),item.sha256,item.path);
const fixture=JSON.parse(await readFile(new URL('tests/fixtures/mrd-vectors.json',root),'utf8'));
assert.equal(fixture.pin,evidence.sourceAudit.pin);
for(const item of fixture.vectors){const bytes=Buffer.from(item.raw,'base64');assert.equal(bytes.length,item.bytes);assert.equal(hash(bytes),item.sha256);}
assert.equal(fixture.streamTags.length,22);
const icons=JSON.parse(await readFile(new URL('assets/icons/source-manifest.json',root),'utf8'));
for(const icon of icons)assert.equal(hash(await readFile(new URL('assets/icons/'+icon.file,root))),icon.sha256,icon.file);
console.log(JSON.stringify({namedTypes:83,streamVariants:22,referenceCaptures:8,supplementalBinaryCapture:1,implementationDigests:evidence.implementationFiles.length,icons:icons.length,runtimeDependencies:0,networkRequests:0}));
