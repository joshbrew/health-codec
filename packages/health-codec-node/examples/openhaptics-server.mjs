/** node examples/openhaptics-server.mjs /absolute/config.health-wire.json owner-id [--sockets] */
import {open} from 'node:fs/promises';
import {isAbsolute} from 'node:path';
import {decodeHealthWire} from 'health-codec/rpc/wire';
import {openHapticsServerModule} from 'health-codec-node/openhaptics/server';
import {startHealthDemoWorker} from 'health-codec-node/server';
const args=process.argv.slice(2),sockets=args.includes('--sockets'),values=args.filter(v=>v!=='--sockets');
if(values.length!==2||!isAbsolute(values[0])||args.some(v=>v.startsWith('--')&&v!=='--sockets'))throw Error('Usage:openhaptics-server.mjs /absolute/config.health-wire.json owner-id [--sockets]');
const handle=await open(values[0],'r');let config;
try{
 const bytes=new Uint8Array(65537);let length=0;
 for(;;){const r=await handle.read(bytes,length,bytes.length-length,null);length+=r.bytesRead;if(length>65536)throw Error('Configuration exceeds64KiB');if(!r.bytesRead)break;}
 config=decodeHealthWire(bytes.subarray(0,length),{maxBytes:65536,maxNodes:4096,maxDepth:20});
}finally{await handle.close();}
const host=await startHealthDemoWorker({...openHapticsServerModule(config),ownerId:values[1],deviceIds:['device'],sockets});
console.log(JSON.stringify({url:host.url,token:host.token,deviceIds:['device'],sockets}));
let closing=false;async function stop(){if(closing)return;closing=true;const result=await host.close();process.exitCode=result.forced?1:0;}
process.once('SIGINT',()=>void stop());process.once('SIGTERM',()=>void stop());
