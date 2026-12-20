import assert from 'node:assert/strict';
import {writeFile,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {runBrowserMediaProof} from '../../health-codec/scripts/browser-media-proof.mjs';
import {openHapticsServerModule} from 'health-codec-node/openhaptics/server';
import {startHealthDemoWorker} from 'health-codec-node/server';
const pythonExecutable=process.env.HEALTH_CODEC_OPENHAPTICS_PYTHON;if(!pythonExecutable)throw Error('Set explicit HEALTH_CODEC_OPENHAPTICS_PYTHON');
const directory=await mkdtemp(join(tmpdir(),'openhaptics-server-browser-')),configFile=join(directory,'config.json');let host;
try{
 const config={device:{pythonExecutable,bridgeLibraryPath:resolve(process.env.HEALTH_CODEC_OPENHAPTICS_MONITOR??'.temp/openhaptics-final-native/monitor.dll'),libraryPath:resolve(process.env.HEALTH_CODEC_OPENHAPTICS_FIXTURE??'.temp/openhaptics-final-native/fixture.dll'),profile:'windows-3.5.0-x64',selection:{configName:'threaded',serialNumber:new Uint8Array([79,72,255])},mode:'stopped-scheduler-monitor',reads:[{parameter:'HD_CURRENT_POSITION',accessor:'hdGetDoublev',count:3},{parameter:'HD_CURRENT_ENCODER_VALUES',accessor:'hdGetLongv',count:6},{parameter:'HD_CURRENT_FORCE',accessor:'hdGetDoublev',count:3},{parameter:'HD_CURRENT_TORQUE',accessor:'hdGetDoublev',count:3}]},audience:[{subject:'owner',targetUserId:'owner'}]};
 const result=await runBrowserMediaProof({title:'OpenHaptics authenticated browser monitoring',resources:{'/config.json':configFile,'/proof.mjs':fileURLToPath(new URL('../../health-codec/tests/openhaptics-server-browser-proof.mjs',import.meta.url))},prepare:async({origin})=>{host=await startHealthDemoWorker({...openHapticsServerModule(config),deviceIds:['device'],ownerId:'owner',allowedOrigins:[origin],sockets:false});await writeFile(configFile,JSON.stringify({url:host.url,token:host.token}));},proof:async function(){const {runOpenHapticsServerBrowserProof}=await import('/proof.mjs');return {...await runOpenHapticsServerBrowserProof(await(await fetch('/config.json')).json()),moduleWorker:true};},validate:r=>{assert.equal(r.browserAuthenticatedHttp,true);assert.equal(r.nativeApiHostOnly,true);assert.equal(r.outputDenied,true);assert.equal(r.vendorSdkLoaded,false);}});
 delete result.physicalNeon;assert.deepEqual(await host.close(),{forced:false});
 if(process.env.HEALTH_CODEC_OPENHAPTICS_SERVER_BROWSER_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_OPENHAPTICS_SERVER_BROWSER_EVIDENCE,JSON.stringify(result,null,2)+'\n');
}finally{await host?.close();}
