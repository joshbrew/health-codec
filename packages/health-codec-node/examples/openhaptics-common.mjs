// Explicit local demo. Supply your own trusted JS module exporting native options.
import {isAbsolute} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHealthApi,consumeHealthStream} from 'health-codec/api';
import {openHapticsDevice} from 'health-codec-node/openhaptics/device';
const [configPath,countText='3']=process.argv.slice(2),count=Number(countText);
if(!configPath||!isAbsolute(configPath)||!Number.isInteger(count)||count<1||count>1000)throw Error('Usage: node openhaptics-common.mjs <absolute trusted config.mjs> [1..1000 readings]');
const {default:options}=await import(pathToFileURL(configPath).href);
const definition=openHapticsDevice(options),api=createHealthApi({arm:definition});
let received=0;
try{
 const arm=await api.start('arm');
 console.dir((await arm.getProfile()).data,{depth:3});
 await consumeHealthStream(arm.stream('activity'),async reading=>{console.dir(reading,{depth:5});if(++received>=count)return false;});
}finally{
 await api.close();
 console.dir({cleanup:definition.api.lastCloseResult},{depth:4});
}
