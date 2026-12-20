// node examples/senso-device.mjs /absolute/trusted-senso.json > owned-events.ndjson
import{readFile}from'node:fs/promises';import{once}from'node:events';import{sensoDevice}from'health-codec-node/senso/device';import{createHealthApi}from'health-codec/api';import{encodeHealthWire}from'health-codec/rpc/wire';
const[path]=process.argv.slice(2);if(!path)throw Error('Usage:senso-device.mjs /absolute/trusted-senso.json');const bytes=await readFile(path);if(bytes.length>65536)throw Error('Trusted configuration exceeds64KiB');
const controller=new AbortController(),api=createHealthApi({glove:sensoDevice({...JSON.parse(bytes.toString('utf8')),signal:controller.signal})});process.once('SIGINT',()=>controller.abort());process.once('SIGTERM',()=>controller.abort());
try{const glove=await api.start('glove');for await(const reading of glove.stream('events')){if(reading.status!=='ok')throw Error('Senso read failed');if(!process.stdout.write(Buffer.concat([Buffer.from(encodeHealthWire(reading.raw)),Buffer.from('\n')])))await once(process.stdout,'drain');}}
catch(error){if(!controller.signal.aborted)throw error;}finally{await api.close();}
