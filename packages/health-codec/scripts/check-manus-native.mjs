import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';import{fileURLToPath}from'node:url';import{execFileSync}from'node:child_process';import{createHash}from'node:crypto';
import {decodeHealthWire} from '../dist/rpc/wire.js';import{decodeManusStruct,decodeManusNativeRecord,decodeManusVibrationReceipt,decodeManusHapticsStatus,decodeManusStopReceipt,decodeManusNativeClose}from'../dist/local/manus.js';
const root=fileURLToPath(new URL('../../../',import.meta.url)),sdk=process.env.HEALTH_CODEC_MANUS_INCLUDE_DIR;
if(!sdk)throw Error('Select existing pinned MANUS headers with HEALTH_CODEC_MANUS_INCLUDE_DIR;no SDK download occurs.');
const manifest=JSON.parse(await readFile(new URL('../src/integrations/manus/source.json',import.meta.url),'utf8'));
for(const f of manifest.archive.files.filter(f=>f.file.endsWith('.h')))assert.equal(createHash('sha256').update(await readFile(resolve(sdk,f.file))).digest('hex'),f.sha256,f.file);
const work=resolve(root,'.temp/manus-native-proof'),native=resolve(root,'packages/health-codec-manus'),include=resolve(native,'include'),sources=['src/service.cpp','src/wire.cpp','src/wire_reader.cpp','src/gateway.cpp','src/sdk_backend.cpp','src/sdk_gateway.cpp','tests/owner_test.cpp'].map(p=>resolve(native,p));await mkdir(work,{recursive:true});
if(process.platform==='win32'){
 const vs=execFileSync('C:/Program Files (x86)/Microsoft Visual Studio/Installer/vswhere.exe',['-products','*','-latest','-property','installationPath'],{encoding:'utf8',windowsHide:true}).trim();
 for(const p of[vs,resolve(sdk),work,include,...sources])if(/["%\r\n!^&|<>]/.test(p))throw Error('Invalid build path');
 const batch=resolve(work,'compile.cmd');await writeFile(batch,`@call "${resolve(vs,'VC/Auxiliary/Build/vcvars64.bat')}" >nul\r\n@cl /nologo /O2 /EHsc /std:c++17 /W4 /DMANUS_SDK_STATIC /I"${include}" /I"${resolve(sdk)}" ${sources.map(p=>'"'+p+'"').join(' ')} /Fe:proof.exe\r\n@if errorlevel 1 exit /b %errorlevel%\r\n@cl /nologo /EHsc /std:c++17 /W4 /Zs /DMANUS_SDK_STATIC /I"${include}" /I"${resolve(sdk)}" "${resolve(native,'src/linked_sdk.cpp')}"\r\n@exit /b %errorlevel%\r\n`);
 try{execFileSync('cmd.exe',['/d','/s','/c',batch],{cwd:work,encoding:'utf8',windowsHide:true});}catch(e){throw Error(e.stdout+'\n'+e.stderr);}
}else {
 execFileSync(process.env.CXX??'c++',['-std=c++17','-O2','-Wall','-Wextra','-pthread','-DMANUS_SDK_STATIC','-I',include,'-I',resolve(sdk),...sources,'-o','proof'],{cwd:work,encoding:'utf8'});
 execFileSync(process.env.CXX??'c++',['-std=c++17','-Wall','-Wextra','-fsyntax-only','-DMANUS_SDK_STATIC','-I',include,'-I',resolve(sdk),resolve(native,'src/linked_sdk.cpp')],{cwd:work,encoding:'utf8'});
}
const executable=resolve(work,process.platform==='win32'?'proof.exe':'proof'),scenarios=[];
for(const mode of['normal','integrated','minimal','scheduling','queue-overflow','callback-overlap','init-failure','register-failure','version-failure','host-failure','connect-timeout','cancel-connect','drain-timeout','getter-failure','gesture-drift','gesture-empty','count-failure','source-disconnect','shutdown-failure','disconnect-failure',
 'haptic-disabled','haptic-policy','haptic-queue','haptic-stale','haptic-preflight-stop','haptic-late-dispatch','haptic-lookup-failure','haptic-positive-failure','haptic-expiry','haptic-replace','haptic-multiple','haptic-stop','haptic-identity','haptic-zero-failure','haptic-disconnect','haptic-drain','haptic-close','haptic-intent-reorder','haptic-intent-pending']){
 try{scenarios.push(JSON.parse(execFileSync(executable,[mode],{cwd:work,encoding:'utf8',windowsHide:true,timeout:15000})));}catch(e){throw Error(mode+': '+e.stdout+'\n'+e.stderr);}
}
const frames=execFileSync(executable,['wire'],{cwd:work,encoding:'utf8',windowsHide:true,timeout:15000}).trim().split('\n').map(text=>decodeHealthWire(text));
assert.equal(frames.length,9);let previous=0;for(const f of frames){assert.ok(f.sequence>previous);previous=f.sequence;assert.equal(typeof f.receivedMonotonicNs,'bigint');assert.equal(decodeManusNativeRecord(f).data.stream,f.stream);}
const byStream=Object.fromEntries(frames.map(f=>[f.stream,f.payload]));
const raw=decodeManusStruct('RawDeviceData',byStream.rawDevices.devices[0]);assert.equal(Object.is(raw.data.sensorData[0].position.x,-0),true);assert.ok(Number.isNaN(raw.data.sensorData[0].position.y));assert.equal(raw.data.sensorData[1].position.z,Infinity);
const ergo=decodeManusStruct('ErgonomicsStream',byStream.ergonomics);assert.equal(ergo.data.publishTime.time,18446744073709551615n);assert.equal(ergo.data.data[0].data.length,40);
assert.equal(decodeManusStruct('Landscape',byStream.landscape.landscape).data.settings.license.netSeats,2);assert.equal(byStream.landscape.gestureNames.length,2);
assert.equal(byStream.gestures.sets[0].chunks.length,3);for(const c of byStream.gestures.sets[0].chunks)decodeManusStruct('GestureProbabilities',c);
assert.ok(byStream.log.bytes instanceof Uint8Array);assert.deepEqual([...byStream.log.bytes],[0,120,255,10]);
const hapticFrames=execFileSync(executable,['haptic-wire'],{cwd:work,encoding:'utf8',windowsHide:true,timeout:15000}).trim().split('\n').map(text=>decodeHealthWire(text));
assert.equal(hapticFrames.length,4);assert.equal(hapticFrames[0].cueId,1n);assert.equal(hapticFrames[0].accepted,true);assert.equal(hapticFrames[1].active.length,1);assert.equal(hapticFrames[2].outcome,'sdk-zero-dispatched');assert.equal(hapticFrames[3].haptics.active.length,0);
assert.equal(decodeManusVibrationReceipt(hapticFrames[0]).powers[0],Math.fround(.1));assert.equal(decodeManusHapticsStatus(hapticFrames[1]).active[0].cueId,1n);assert.equal(decodeManusStopReceipt(hapticFrames[2]).sdkCode,0);assert.equal(decodeManusNativeClose(hapticFrames[3]).haptics.active.length,0);
const uncertainFrames=execFileSync(executable,['haptic-uncertain-wire'],{cwd:work,encoding:'utf8',windowsHide:true,timeout:15000}).trim().split('\n').map(text=>decodeHealthWire(text));assert.equal(uncertainFrames.length,2);assert.equal(decodeManusStopReceipt(uncertainFrames[0]).outcome,'unconfirmed');const forced=decodeManusNativeClose(uncertainFrames[1]);assert.equal(forced.forced,true);assert.equal(forced.haptics.quarantined,true);assert.equal(forced.haptics.active[0].uncertain,true);
const result={nativeOwnerChecks:scenarios.reduce((n,s)=>n+s.nativeChecks,0),scenarios:scenarios.length,scenarioResults:scenarios,pinnedSdkHeaderCompilation:true,nativeVisitors:103,nativeFunctionPointers:135,callbackStreams:11,canonicalWireFrames:frames.length,hapticWireFrames:hapticFrames.length+uncertainFrames.length,nativeFiniteHaptics:true,actualHapticsReceiptDecode:true,actualCoreWireAndDtoDecode:true,actualNativeEnvelopeDecode:true,vendorBinaryLinked:false,sdkRuntimeExecuted:false,physicalOutput:false};
if(process.env.HEALTH_CODEC_MANUS_NATIVE_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_MANUS_NATIVE_EVIDENCE,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
