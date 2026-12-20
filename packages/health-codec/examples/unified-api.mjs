// Offline demonstration: controlled responses only. No account login, network requests, tokens, storage or radio discovery.
import {createHealthApi,defineHealthDevice,healthReady,healthReading} from '../dist/api/index.js';
import {ouraDevice} from '../dist/api/sources.js';
import {createOuraDataClient} from '../dist/cloud/oura.js';

const sleepPage={data:[{id:'example-sleep',total_sleep_duration:0,score:null}],next_token:null};
const ring=ouraDevice(createOuraDataClient({sandbox:true,request:async()=>({data:sleepPage,headers:{}})}));
const optical=defineHealthDevice({
  id:'offline-optical',transport:'serial',setup:async()=>healthReady({clockId:'example-sample-clock'}),
  api:{describe:()=>({channels:['red','infrared'],unit:'count',sampleRateHz:100})},
  streams:{ppg:async function*(request){
    for(let index=0;index<request.blocks;index++){
      const raw={red:new Int32Array(16),infrared:new Int32Array(16),sampleIndex:index*16,sampleRateHz:100};
      yield healthReading(raw);
    }
  }},
});
const health=createHealthApi({ring,optical});
await health.device('ring').setup();await health.device('optical').setup();
const sleep=await health.device('ring').getSleep({start:'2026-10-01'});
const unsupported=await health.device('ring').getPpg();
let blocks=0,samples=0;
for await(const result of health.device('optical').stream('ppg',{blocks:2})){
  if(result.status!=='ok')throw Error(result.status);
  if(result.raw!==result.data.ppg)throw Error('Native payload identity lost');
  blocks++;samples+=result.data.ppg.red.length;
}
await health.close();
console.log(JSON.stringify({mode:'offline',sleepStatus:sleep.status,rawIdentity:sleep.raw===sleepPage,ppgOnRing:unsupported.status,streamedBlocks:blocks,samplesPerOpticalChannel:samples}));
