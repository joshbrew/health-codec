/** Offline source/provenance audit. No schema fetching or generator subprocess at import/runtime. */
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const root=new URL('../',import.meta.url);
const inventory=JSON.parse(await readFile(new URL('evidence/coverage/ismrmrd-xml-coverage.json',root),'utf8'));
for(const entry of inventory.implementationFiles){
 const bytes=await readFile(new URL(entry.path,root));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256,entry.path);
}
const xsd=await readFile(new URL('src/integrations/ismrmrd/schema/ismrmrd.xsd',root));
assert.equal(createHash('sha256').update(xsd).digest('hex'),inventory.sourceAudit.schemaSha256);
assert.ok(!/<xs:(?:import|include)\b/.test(xsd.toString()));
const pkg=JSON.parse(await readFile(new URL('package.json',root),'utf8'));
assert.ok(pkg.exports['./clinical/ismrmrd/xml']);
assert.equal(Object.keys(pkg.dependencies??{}).length,0);
const manifest=JSON.parse(await readFile(new URL('assets/icons/source-manifest.json',root),'utf8'));
for(const entry of manifest){
 const bytes=await readFile(new URL('assets/icons/'+entry.file,root));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256,entry.file);
}
console.log(JSON.stringify({implementationDigests:inventory.implementationFiles.length,schemaSha256:inventory.sourceAudit.schemaSha256,namedTypes:inventory.namedTypes,icons:manifest.length,runtimeDependencies:0,networkRequests:0}));
