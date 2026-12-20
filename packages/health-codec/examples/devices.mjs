// Entirely synthetic: no BLE chooser, serial port, health store or cloud connection.
import { createDeviceStream, decodeAds131m08, deviceReadingToSignalBlock } from '../dist/local/devices/index.js';
const raw = new Uint8Array(225); raw.set([0, 0, 10]);
const packet = decodeAds131m08(raw)[0];
const reading = { source: {targetUserId:'synthetic-participant',connectionId:'synthetic-session',deviceId:'synthetic-adc',transport:'fixture'}, profileId:'ads131m08',stream:'eeg',sequence:0,receivedTimeMs:0,packet };
const block = deviceReadingToSignalBlock(reading,{sequence:0,sampleRateHz:250,startTimeMs:0,clockId:'synthetic:sample-clock',channels:[{key:'eeg1',unit:'count'}]});
console.log(JSON.stringify({synthetic:true,streamId:block.streamId,samples:block.channels[0].values.length,firstValue:block.channels[0].values[0]}));
const text = createDeviceStream({profile:'hegduino',stream:'serial'});
const frames=[]; for(const chunk of ['123|0|2','|3\nboot log\n'])text.push(new TextEncoder().encode(chunk),packet=>frames.push({kind:packet.kind,deviceTime:packet.deviceTime,text:packet.text}));
text.finish(()=>{}); console.log(JSON.stringify({synthetic:true,frames}));
