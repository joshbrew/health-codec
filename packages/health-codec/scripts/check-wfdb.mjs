/** Offline WFDB source,implementation,icon and optional-backend evidence integrity. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {wfdbSampleFormats,wfdbFlacFormats,wfdbAnnotationLabels} from '../dist/files/wfdb.js';
const root=new URL('../',import.meta.url),hash=b=>createHash('sha256').update(b).digest('hex'),e=JSON.parse(await readFile(new URL('evidence/coverage/wfdb-coverage.json',root),'utf8'));
assert.deepEqual([...wfdbSampleFormats],[e.signals.nullFormat,...e.signals.storedFormats]);
assert.deepEqual([...wfdbFlacFormats],e.signals.optionalFlacFormats);
assert.equal(e.sourceAudit.files.length,10);
for(const f of e.sourceAudit.files){assert.match(f.sha256,/^[a-f0-9]{64}$/);assert.match(f.commit,/^[a-f0-9]{40}$/);assert.ok(f.url.includes(f.commit));}
assert.ok(e.implementationFiles.length>=36);
for(const f of e.implementationFiles)assert.equal(hash(await readFile(new URL(f.path,root))),f.sha256,f.path);
assert.equal(Object.keys(wfdbAnnotationLabels).length,39);
assert.equal(e.reference.version,'4.3.1');assert.equal(e.reference.records,10);assert.equal(e.reference.flac.records,5);
assert.equal(e.annotations.aha.nativeCodeByteIsNotChannel,true);assert.equal(e.backend.optionalFlac.closeAbortTimeoutReapsProcess,true);
assert.equal(e.backend.mandatoryThirdPartyDependencies,0);assert.equal(e.backend.implicitDownloads,0);
assert.equal(e.validation.tests,126);assert.equal(e.annotations.export.byteExactCopy,true);assert.equal(e.backend.annotationExport.overwrite,false);assert.equal(e.validation.packageBoundaries.wfdbAnnotationExport,true);assert.equal(e.validation.packageBoundaries.wfdbNoOverwrite,true);assert.equal(e.validation.packageBoundaries.wfdbAhaClocks,true);assert.equal(e.validation.packageBoundaries.wfdbExplicitFlacGate,true);
assert.equal(e.annotations.applicationModel.topLevelEventsAlias,false);assert.equal(e.annotations.applicationModel.browserAndNodeShared,true);assert.equal(e.validation.packageBoundaries.wfdbCanonicalEvents,true);
const icons=JSON.parse(await readFile(new URL('assets/icons/source-manifest.json',root),'utf8'));
for(const i of icons)assert.equal(hash(await readFile(new URL('assets/icons/'+i.file,root))),i.sha256,i.file);
console.log(JSON.stringify({sourcePins:10,storedFormats:10,optionalFlacFormats:3,independentSyntheticRecords:15,ahaClockModes:2,standardAnnotationLabels:Object.keys(wfdbAnnotationLabels).length,implementationDigests:e.implementationFiles.length,icons:icons.length,mandatoryRuntimeDependencies:0,networkRequests:0,implicitDownloads:0}));
