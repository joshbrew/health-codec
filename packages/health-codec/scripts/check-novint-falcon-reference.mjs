import fs from 'node:fs';import {createHash} from 'node:crypto';import {resolve,isAbsolute} from 'node:path';import {spawnSync} from 'node:child_process';import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {decodeNovintFalconFrame,encodeNovintFalconCommand} from '../dist/local/novint-falcon.js';
const [sourceRoot,compiler,outputDir]=process.argv.slice(2);if(!sourceRoot||!compiler||!outputDir||![compiler,outputDir].every(isAbsolute))throw Error('Supply source-root absolute-compiler absolute-output-dir in an initialized compiler environment');
const root=resolve(sourceRoot),out=resolve(outputDir),source=JSON.parse(fs.readFileSync(new URL('../src/integrations/novint-falcon/source.json',import.meta.url)));
for(const f of source.files)assert.equal(createHash('sha256').update(fs.readFileSync(resolve(root,f.path))).digest('hex'),f.sha256,f.path);
fs.mkdirSync(out,{recursive:true});const executable=resolve(out,process.platform==='win32'?'reference.exe':'reference');
const inputs=[resolve(root,'src/core/FalconFirmware.cpp'),resolve(root,'src/firmware/FalconFirmwareNovintSDK.cpp'),fileURLToPath(new URL('../tests/novint-falcon-reference.cpp',import.meta.url))];
const args=process.platform==='win32'?['/nologo','/O2','/EHsc','/std:c++17','/DENABLE_LOGGING=0','/I'+resolve(root,'include'),...inputs,'/Fe:'+executable]:['-std=c++17','-O2','-DENABLE_LOGGING=0','-I'+resolve(root,'include'),...inputs,'-o',executable];
const built=spawnSync(compiler,args,{cwd:out,encoding:'utf8',windowsHide:true,shell:false});assert.equal(built.status,0,built.stdout+built.stderr);
const run=spawnSync(executable,[],{cwd:out,encoding:'utf8',windowsHide:true,shell:false,timeout:15000,maxBuffer:1048576});assert.equal(run.status,0,run.stdout+run.stderr);
const rows=run.stdout.trim().split(/\r?\n/).map(s=>JSON.parse(s));assert.equal(rows.length,512);
for(const r of rows){const frame=decodeNovintFalconFrame(new Uint8Array(r.packet));assert.deepEqual(frame.encoders,r.encoders);assert.equal(frame.gripMask,r.gripMask);assert.equal(frame.homingMask,r.homingMask);assert.equal(frame.raw.length,16);assert.deepEqual(Array.from(encodeNovintFalconCommand({motorCommands:r.encoders,ledMask:r.ledMask,homingMode:r.homingMode})),r.command);}
assert.ok(rows.some(r=>r.rawStringBytes===14&&r.packet[14]===0));
const evidence={pinnedSourceHashes:true,compiledUpstreamFormatter:true,independentVectors:512,commandPacketsMatched:true,decoderPacketsMatched:true,nulTruncationConfirmed:true,usbDriverLinked:false,firmwareLoaded:false,deviceOpened:false,outputDispatched:false};
if(process.env.HEALTH_CODEC_NOVINT_REFERENCE_EVIDENCE)fs.writeFileSync(process.env.HEALTH_CODEC_NOVINT_REFERENCE_EVIDENCE,JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify(evidence));
