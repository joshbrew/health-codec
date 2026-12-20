import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { createLslOutlet,createLslSession,resolveLslStreams } from '../src/index.mjs';
import { startNativeGateway } from '../src/gateway.mjs';
// Explicit synthetic lab only. Native libraries are supplied by the operator, never downloaded here.
const libraryPath=process.env.HEALTH_CODEC_LSL_LIBRARY;
if(!libraryPath)throw new Error('Set HEALTH_CODEC_LSL_LIBRARY to the absolute liblsl library path');
const sourceId=`health-codec-synthetic-lab-${randomUUID()}`,rate=250,batchSamples=32;
const source={targetUserId:'synthetic-participant',connectionId:randomUUID(),deviceId:sourceId,transport:'liblsl-synthetic'};
const outlet=createLslOutlet({libraryPath,source,capacitySamples:1024,outlet:{name:'Synthetic EEG · native liblsl',type:'HealthCodecDemo',sourceId,format:'float32',sampleRateHz:rate,channels:[{key:'signal',label:'Synthetic signal',unit:'uV'},{key:'reference',label:'Unfiltered reference',unit:'uV'}]}});
let gateway,timer,pushing=false,stopping=false,sequence=0,sample=0;
async function stop(){if(stopping)return;stopping=true;clearInterval(timer);await gateway?.close();await outlet.close();}
process.once('SIGINT',()=>{void stop().finally(()=>process.exit(0));});process.once('SIGTERM',()=>{void stop().finally(()=>process.exit(0));});
process.stdin.on('data',chunk=>{if(chunk.toString().trim()==='stop')void stop().finally(()=>process.exit(0));});
try {
  const {descriptors}=await outlet.ready,clockId=descriptors[0].clockId;
  const found=await resolveLslStreams({libraryPath,selector:{property:'source_id',value:sourceId},resolveTimeoutMs:2000});
  if(found.length!==1)throw new Error('Synthetic lab outlet discovery failed');
  const uid=found[0].id,base=await outlet.clock()-batchSamples/rate;
  gateway=await startNativeGateway({allowedOrigins:['http://127.0.0.1:4174'],port:Number(process.env.HEALTH_CODEC_GATEWAY_PORT??0),streams:{'synthetic-lsl':{name:'Synthetic EEG · real liblsl transport',operations:['read','clockCorrection'],create:()=>createLslSession({libraryPath,source,selector:{property:'uid',value:uid},batchSamples:128,capacitySamples:1024,includeXml:true})}}});
  const config={url:gateway.url,token:gateway.token,streamId:'synthetic-lsl'};
  if(process.env.HEALTH_CODEC_GATEWAY_CONFIG)await writeFile(process.env.HEALTH_CODEC_GATEWAY_CONFIG,JSON.stringify(config),{encoding:'utf8',mode:0o600});
  console.log(JSON.stringify({url:gateway.url,configFile:process.env.HEALTH_CODEC_GATEWAY_CONFIG??null,source:'synthetic, no physical sensors'},null,2));
  timer=setInterval(async()=>{
    if(pushing || stopping)return;pushing=true;
    try {
      const timestamps=new Float64Array(batchSamples),values=new Float32Array(batchSamples);
      for(let i=0;i<batchSamples;i++,sample++){const t=sample/rate;timestamps[i]=base+t;values[i]=24*Math.sin(2*Math.PI*10*t)+6*Math.sin(2*Math.PI*60*t);}
      await outlet.push({source,streamId:sourceId,sequence:sequence++,sampleRateHz:rate,clockId,timestamps,channels:[{key:'signal',unit:'uV',values},{key:'reference',unit:'uV',values}],native:{bufferedSamples:0,capacitySamples:1024,atCapacity:false,droppedSamples:null}});
    }catch(error){console.error(error.message);await stop();process.exitCode=1;}finally{pushing=false;}
  },batchSamples/rate*1000);
}catch(error){await stop();throw error;}
