// node examples/teslasuit-server.mjs /absolute/trusted-config.json /absolute/private-session.json
import {readFile,writeFile} from 'node:fs/promises';
import {teslasuitServerModule} from 'health-codec-node/teslasuit/server';
import {decodeHealthWire} from 'health-codec/rpc/wire';
import {startHealthDemoWorker} from 'health-codec-node/server';
const [configPath,sessionPath]=process.argv.slice(2);
if(!configPath||!sessionPath)throw Error('Usage: teslasuit-server.mjs trusted-config.json private-session.json');
const bytes=await readFile(configPath);if(bytes.byteLength>262144)throw Error('Trusted configuration exceeds256KiB');
// Use canonical health-wire JSON,including its tagged Uint8Array UUID;no second configuration format.
const config=decodeHealthWire(bytes,{maxBytes:262144,maxNodes:65536,maxDepth:64});
const selected=teslasuitServerModule(config);
if(!config.audience.some(a=>a.subject==='local-owner'&&a.targetUserId==='local-owner'))throw Error('Demo requires a local-owner audience entry');
const server=await startHealthDemoWorker({...selected,ownerId:'local-owner',deviceIds:['suit'],timeoutMs:Math.min(300000,(config.backend.startupTimeoutMs??30000)+5000),sockets:false});
try{await writeFile(sessionPath,JSON.stringify({url:server.url,token:server.token,timeoutMs:(config.backend.startupTimeoutMs??30000)+10000})+'\n',{mode:0o600,flag:'wx'});}catch(error){await server.close();throw error;}
console.info('Teslasuit read-only demo listening at '+server.url+';private session details written to the selected file.');
let closing;const close=()=>closing??=server.close().then(receipt=>{process.exitCode=receipt.forced?1:0;});
process.once('SIGINT',()=>{void close();});process.once('SIGTERM',()=>{void close();});
