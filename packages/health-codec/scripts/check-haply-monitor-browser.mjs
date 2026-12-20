import assert from 'node:assert/strict';import{fileURLToPath}from'node:url';import{writeFile,mkdtemp}from'node:fs/promises';import{tmpdir}from'node:os';import{join}from'node:path';
import{runBrowserMediaProof}from'./browser-media-proof.mjs';
import{startHaplyMonitorPeer}from'../tests/haply-monitor-peer.mjs';
const peer=await startHaplyMonitorPeer(),directory=await mkdtemp(join(tmpdir(),'haply-monitor-browser-')),config=join(directory,'config.json');await writeFile(config,JSON.stringify(peer.config));
try{
 const result=await runBrowserMediaProof({title:'Selected Haply monitoring in a real module worker',resources:{'/config.json':config,'/proof.mjs':fileURLToPath(new URL('../tests/haply-monitor-proof.mjs',import.meta.url))},
  proof:async function(){const{runHaplyMonitorProof}=await import('/proof.mjs');return {...await runHaplyMonitorProof(await(await fetch('/config.json')).json(),'/core/local/haply-device.js','/core/api/index.js'),moduleWorker:true};},
  validate:r=>{assert.equal(r.demandDrivenProbes,3);assert.equal(r.serviceEventsSeparate,true);assert.equal(r.confirmedSocketCleanup,true);}});
 delete result.physicalNeon;assert.deepEqual(peer.errors,[]);assert.equal(peer.commands.length,3);
 if(process.env.HEALTH_CODEC_HAPLY_MONITOR_BROWSER_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_HAPLY_MONITOR_BROWSER_EVIDENCE,JSON.stringify(result,null,2)+'\n');
}finally{await peer.close();}
