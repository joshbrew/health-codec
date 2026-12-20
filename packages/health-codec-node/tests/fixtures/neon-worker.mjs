import {parentPort,workerData} from 'node:worker_threads';
import {createHealthApi} from 'health-codec/api';
import {neonDevice} from 'health-codec/local/neon';
import {createNeonNodeStreamFactory} from '../../src/neon.mjs';
try {
 const health=createHealthApi({eyes:neonDevice({gaze:'gaze'},{origin:workerData.origin,expectedDeviceId:'synthetic-phone',source:{targetUserId:'synthetic-user',deviceId:'synthetic-phone',connectionId:'synthetic-worker',transport:'neon-network'},openStream:createNeonNodeStreamFactory({host:'127.0.0.1'}),batchPackets:2})});
 const eyes=await health.start('eyes',{}),reading=await eyes.getGaze(),stop=eyes.api.lastStopResult;await eyes.disconnect();const buffers=new Set(reading.raw.readings.map(r=>r.packet.raw.buffer));parentPort.postMessage({reading,stop},[...buffers]);
}catch(e){parentPort.postMessage({error:e.code??e.name});}
