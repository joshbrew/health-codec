import assert from'node:assert/strict';import{writeFile,mkdtemp}from'node:fs/promises';import{join}from'node:path';import{tmpdir}from'node:os';import{fileURLToPath}from'node:url';
import{runBrowserMediaProof}from'../../health-codec/scripts/browser-media-proof.mjs';import{startHaplyMonitorPeer}from'../../health-codec/tests/haply-monitor-peer.mjs';
import{haplyServerModule}from'health-codec-node/haply/server';import{startHealthDemoWorker}from'health-codec-node/server';import{serverConfig}from'../tests/haply-server-proof.mjs';
const peer=await startHaplyMonitorPeer(),directory=await mkdtemp(join(tmpdir(),'haply-server-browser-')),configFile=join(directory,'config.json');let host;
try{
 const result=await runBrowserMediaProof({title:'Haply authenticated worker-server browser client',resources:{'/config.json':configFile,'/proof.mjs':fileURLToPath(new URL('../../health-codec/tests/haply-server-browser-proof.mjs',import.meta.url))},
  prepare:async({origin})=>{host=await startHealthDemoWorker({...haplyServerModule(serverConfig(peer)),deviceIds:['device','events'],ownerId:'owner',allowedOrigins:[origin],sockets:false});await writeFile(configFile,JSON.stringify({url:host.url,token:host.token}));},
  proof:async function(){const{runHaplyServerBrowserProof}=await import('/proof.mjs');return{...await runHaplyServerBrowserProof(await(await fetch('/config.json')).json()),moduleWorker:true};},
  validate:r=>{assert.equal(r.browserAuthenticatedHttp,true);assert.equal(r.nativeApiHostOnly,true);assert.equal(r.outputDenied,true);}});
 delete result.physicalNeon;assert.equal(peer.commands.length,1);assert.deepEqual(peer.errors,[]);assert.deepEqual(await host.close(),{forced:false});
 if(process.env.HEALTH_CODEC_HAPLY_SERVER_BROWSER_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_HAPLY_SERVER_BROWSER_EVIDENCE,JSON.stringify(result,null,2)+'\n');
}finally{await host?.close();await peer.close();}
