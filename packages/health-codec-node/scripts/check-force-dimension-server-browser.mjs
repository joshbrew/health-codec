import assert from 'node:assert/strict';
import {writeFile,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {runBrowserMediaProof} from '../../health-codec/scripts/browser-media-proof.mjs';
import {forceDimensionServerModule} from 'health-codec-node/force-dimension/server';
import {startHealthDemoWorker} from 'health-codec-node/server';
const pythonExecutable=process.env.HEALTH_CODEC_FORCE_DIMENSION_PYTHON;if(!pythonExecutable)throw Error('Set explicit HEALTH_CODEC_FORCE_DIMENSION_PYTHON');
const directory=await mkdtemp(join(tmpdir(),'force-dimension-server-browser-')),configFile=join(directory,'config.json');let host;
try{
 const config={device:{pythonExecutable,libraryPath:resolve('normal.dll'),bridgePath:fileURLToPath(new URL('../tests/force_dimension_fixture.py',import.meta.url)),selection:{index:1,serialNumber:65535,systemType:104},mode:'brake-monitor',operations:['dhdGetPosition','dhdGetForceAndTorque','dhdGetStatus']},audience:[{subject:'owner',targetUserId:'owner'}]};
 const result=await runBrowserMediaProof({title:'Force Dimension authenticated browser monitoring',resources:{'/config.json':configFile,'/proof.mjs':fileURLToPath(new URL('../../health-codec/tests/force-dimension-server-browser-proof.mjs',import.meta.url))},prepare:async({origin})=>{host=await startHealthDemoWorker({...forceDimensionServerModule(config),deviceIds:['device'],ownerId:'owner',allowedOrigins:[origin],sockets:false});await writeFile(configFile,JSON.stringify({url:host.url,token:host.token}));},proof:async function(){const {runForceDimensionServerBrowserProof}=await import('/proof.mjs');return {...await runForceDimensionServerBrowserProof(await(await fetch('/config.json')).json()),moduleWorker:true};},validate:r=>{assert.equal(r.browserAuthenticatedHttp,true);assert.equal(r.nativeApiHostOnly,true);assert.equal(r.outputDenied,true);assert.equal(r.vendorSdkLoaded,false);}});
 delete result.physicalNeon;assert.deepEqual(await host.close(),{forced:false});
 if(process.env.HEALTH_CODEC_FORCE_DIMENSION_SERVER_BROWSER_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_FORCE_DIMENSION_SERVER_BROWSER_EVIDENCE,JSON.stringify(result,null,2)+'\n');
}finally{await host?.close();}
