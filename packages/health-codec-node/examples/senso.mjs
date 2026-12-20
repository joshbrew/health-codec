// node examples/senso.mjs /absolute/trusted-senso.json > owned-observations.ndjson
import{readFile}from'node:fs/promises';import{once}from'node:events';
import{connectSenso}from'health-codec-node/senso';import{encodeHealthWire}from'health-codec/rpc/wire';
const [configPath]=process.argv.slice(2);if(!configPath)throw Error('Usage: senso.mjs /absolute/trusted-senso.json');
const bytes=await readFile(configPath);if(bytes.byteLength>65536)throw Error('Trusted configuration exceeds64KiB');
const controller=new AbortController();process.once('SIGINT',()=>controller.abort());process.once('SIGTERM',()=>controller.abort());
const c=await connectSenso({...JSON.parse(bytes.toString('utf8')),signal:controller.signal});
try{for await(const observation of c){const line=Buffer.concat([Buffer.from(encodeHealthWire(observation)),Buffer.from('\n')]);if(!process.stdout.write(line))await once(process.stdout,'drain');}}
catch(error){if(!controller.signal.aborted)throw error;}
finally{if((await c.close()).forced)process.exitCode=1;}
