// node examples/senso-server.mjs /absolute/trusted-senso-server.json owner-id [--sockets]
import{readFile}from'node:fs/promises';import{sensoServerModule}from'health-codec-node/senso/server';import{startHealthDemoWorker}from'health-codec-node/server';
const[path,ownerId,...flags]=process.argv.slice(2);if(!path||!ownerId||flags.some(f=>f!=='--sockets')||flags.length>1)throw Error('Usage:senso-server.mjs /absolute/trusted-config.json owner-id [--sockets]');
const bytes=await readFile(path);if(bytes.length>65536)throw Error('Trusted configuration exceeds64KiB');const config=JSON.parse(bytes.toString('utf8'));
const server=await startHealthDemoWorker({...sensoServerModule(config),ownerId,deviceIds:['glove'],sockets:flags.includes('--sockets'),allowedOrigins:[]});
console.log(JSON.stringify({url:server.url,token:server.token,scope:'single-owner-loopback',physicalDeviceVerified:false}));
let closing;const close=()=>closing??=(async()=>{const receipt=await server.close();if(receipt.forced)process.exitCode=1;})();process.once('SIGINT',()=>void close());process.once('SIGTERM',()=>void close());
