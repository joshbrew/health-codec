/** node examples/force-dimension-server.mjs /absolute/trusted-config.json owner-id [--sockets] */
import {open} from 'node:fs/promises';
import {forceDimensionServerModule} from 'health-codec-node/force-dimension/server';
import {startHealthDemoWorker} from 'health-codec-node/server';
const args=process.argv.slice(2),sockets=args.includes('--sockets'),values=args.filter(v=>v!=='--sockets');
if(values.length!==2||args.some(v=>v.startsWith('--')&&v!=='--sockets'))throw Error('Usage:force-dimension-server.mjs /absolute/trusted-config.json owner-id [--sockets]');
const handle=await open(values[0],'r');let config;
try{const bytes=new Uint8Array(65537);let length=0;for(;;){const r=await handle.read(bytes,length,bytes.length-length,null);length+=r.bytesRead;if(length>65536)throw Error('Configuration exceeds64KiB');if(!r.bytesRead)break;}config=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,length)));}finally{await handle.close();}
const registry=forceDimensionServerModule(config),host=await startHealthDemoWorker({...registry,ownerId:values[1],deviceIds:['device'],sockets});
console.log(JSON.stringify({url:host.url,token:host.token,deviceIds:['device'],sockets}));
let closing=false;async function stop(){if(closing)return;closing=true;const result=await host.close();process.exitCode=result.forced?1:0;}
process.once('SIGINT',()=>void stop());process.once('SIGTERM',()=>void stop());
