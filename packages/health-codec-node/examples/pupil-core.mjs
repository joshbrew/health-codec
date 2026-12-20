// Run on a Node host with Pupil Capture/Service and Pupil Remote enabled.
// npm install zeromq@6.8.0; supply HEALTH_CODEC_CORE_USER and HEALTH_CODEC_CORE_INSTANCE.
import {createHealthApi} from 'health-codec/api';
import {pupilCoreDevice} from 'health-codec/local/pupil-core';
import {createPupilCoreNodeTransport} from '../src/pupil-core.mjs';
const targetUserId=process.env.HEALTH_CODEC_CORE_USER,deviceId=process.env.HEALTH_CODEC_CORE_INSTANCE;
if(!targetUserId||!deviceId)throw new Error('Set the authorized user and explicitly selected Core instance IDs before connecting.');
const health=createHealthApi({eyes:pupilCoreDevice({gaze:'gaze',pupil:'pupil'},{source:{targetUserId,deviceId,connectionId:crypto.randomUUID(),transport:'pupil-core-zmq'},openTransport:createPupilCoreNodeTransport({host:'127.0.0.1'})})});
const eyes=await health.start('eyes',{});
try{const result=await eyes.getGaze();if(result.status==='ok')console.log({topic:result.data.gaze.topic,nativePupilTimeSeconds:result.data.gaze.data.timestamp,confidence:result.data.gaze.data.confidence});else console.log({status:result.status});}finally{await eyes.disconnect();}
