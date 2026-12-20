import assert from 'node:assert/strict';
import {writeFile,unlink} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {runBrowserMediaProof} from '../../health-codec/scripts/browser-media-proof.mjs';
import {startHealthDemoWorker} from 'health-codec-node/server';
import {actronikaServerModule} from 'health-codec-node/actronika/server';
import {serverConfig} from '../tests/actronika-final-proof.mjs';
const configPath=new URL('../../../.temp/actronika-browser-session.json',import.meta.url);let server;
try{
 const result=await runBrowserMediaProof({title:'Actronika authenticated HTTP worker',timeoutMs:15000,resources:{'/session.json':fileURLToPath(configPath)},
  async prepare({origin}){server=await startHealthDemoWorker({...actronikaServerModule(serverConfig()),deviceIds:['vest'],ownerId:'browser-owner',sockets:false,allowedOrigins:[origin]});await writeFile(configPath,JSON.stringify({url:server.url,token:server.token}),{mode:0o600});},
  proof:async function(){
   const {connectHealthServer}=await import('/core/api/remote.js'),config=await(await fetch('/session.json')).json();
   const client=await connectHealthServer(config.url,{token:config.token,timeoutMs:10000});
   try{
    const d=await client.start('vest',{selection:{serialNumber:99},logs:true}),event=await d.getEvents(),status=await d.command('status');
    if('api'in d||client.targetUserId!=='browser-owner')throw Error('Remote ownership/API boundary');
    if(event.status!=='ok'||event.raw.scope!=='device'||event.raw.nativeTick!==33n||event.raw.view[0]!==7||status.status!=='ok'||status.data.descriptor.device.serialNumber!==1234||status.data.descriptor.logs!==false)throw Error('Lost pinned native fields');
    return{browserHttp:true,moduleWorker:true,hostPinnedSetup:true,statusCommand:true,nativeApiLocalOnly:true,typedValuesPreserved:true,simulatedSdkOnly:true,sdkLoaded:false,physicalOutput:false};
   }finally{await client.close();}
  },validate:r=>{assert.equal(r.browserHttp,true);assert.equal(r.statusCommand,true);},
 });
 assert.equal((await server.close()).forced,false);delete result.physicalNeon;result.confirmedCleanup=true;
 if(process.env.HEALTH_CODEC_ACTRONIKA_FINAL_BROWSER_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_ACTRONIKA_FINAL_BROWSER_EVIDENCE,JSON.stringify(result,null,2)+'\n');
}finally{await server?.close();await unlink(configPath).catch(()=>{});}
