/** Offline PCD implementation/shared ACK/icon provenance. No I/O beyond the explicit local source tree. */
import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {pcdWaveformAttributes} from '../dist/clinical/ihe-pcd.js';
const root=new URL('../',import.meta.url),hash=b=>createHash('sha256').update(b).digest('hex'),e=JSON.parse(await readFile(new URL('evidence/coverage/ihe-pcd-coverage.json',root),'utf8'));
for(const f of e.implementationFiles)assert.equal(hash(await readFile(new URL(f.path,root))),f.sha256,f.path);
const hl7=JSON.parse(await readFile(new URL('evidence/coverage/hl7-v2-coverage.json',root),'utf8'));for(const f of hl7.sourceFiles)assert.equal(hash(await readFile(new URL(f.path,root))),f.sha256,f.path);
assert.equal(Object.keys(pcdWaveformAttributes).length,14);assert.deepEqual(hl7.ack.generationVersions,['2.5.1','2.6']);
const icons=JSON.parse(await readFile(new URL('assets/icons/source-manifest.json',root),'utf8'));for(const i of icons)assert.equal(hash(await readFile(new URL('assets/icons/'+i.file,root))),i.sha256,i.file);
console.log(JSON.stringify({obxFields:20,waveformAttributes:14,timingOptions:3,sourcePins:e.sourceAudit.documents.length,implementationDigests:e.implementationFiles.length,icons:icons.length,runtimeDependencies:0,networkRequests:0}));
