import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { connectShimmer } from '../dist/local/shimmer.js';
const sdkPath=process.env.SHIMMER_SDK_MODULE ?? fileURLToPath(new URL('../../../.temp/shimmer-reference/actual-sdk.mjs',import.meta.url));
const available=fs.existsSync(sdkPath),tick=()=>new Promise(r=>setTimeout(r,0));
// Independently encoded protocol facts: gyro XYZ = [-32768, 0, 32767], u24 ticks.
const packet=(t,model)=>Uint8Array.from([0,t&255,(t>>8)&255,(t>>16)&255,...(model==='shimmer3'?[128,0,0,0,127,255]:[0,128,0,0,255,127])]);
for(const model of ['shimmer3','shimmer3r'])test(`actual pinned vendor ${model} handshake, inquiry and fragmented sensor frames cross the owned adapter`,{skip:!available},async()=>{
  const sdk=await import(pathToFileURL(sdkPath)),o=sdk.OPCODES,batches=[],errors=[];
  const transport=new sdk.LoopbackTransport({deviceName:'lab',capabilities:{framed:model==='shimmer3r'}});
  const inquiry=model==='shimmer3'?[2,128,2,0,0,0,0,3,1,10,11,12]:[2,128,2,0,0,0,0,0,0,0,3,1,10,11,12];
  const notify=bytes=>setTimeout(()=>transport.notify(Uint8Array.from(bytes)),0);
  transport.setOnWrite(bytes=>{
    const op=bytes[0];
    if(op===o.GET_DEVICE_VERSION_COMMAND)notify(model==='shimmer3'?[0x25,3]:[255,0x25,10]);
    else if(op===o.GET_FW_VERSION_COMMAND)notify(model==='shimmer3'?[0x2f,3,0,0,0,15,0]:[255,0x2f,3,0,1,0,0,24]);
    else if(op===o.GET_DAUGHTER_CARD_ID_COMMAND)notify([255,0x65,3,48,4,2]);
    else if(op===o.INQUIRY_COMMAND)notify([255,...inquiry]);
    else if(op===o.START_STREAMING_COMMAND||op===o.STOP_STREAMING_COMMAND)notify([255]);
  });
  const client=model==='shimmer3'?new sdk.Shimmer3Client({debug:false,transport}):new sdk.Shimmer3RClient({debug:false,transport});
  const c=await connectShimmer({model,transport:model==='shimmer3'?'serial':'bluetooth',ownership:'exclusive',expectedDeviceId:'lab',createClient:()=>client,batchFrames:1,onBatch:b=>batches.push(b),onError:e=>errors.push(e)});
  try{
    assert.equal(c.descriptor.inquiry.samplingRateHz,51.2);assert.deepEqual(c.descriptor.inquiry.channelIds,[10,11,12]);await c.start();
    const data=Uint8Array.from([...packet(100,model),...packet(740,model),...packet(1380,model),...packet(2020,model)]);
    for(const fragment of [data.subarray(0,3),data.subarray(3,17),data.subarray(17)]){transport.notify(fragment);await tick();}
    assert.equal(errors.length,0);assert.ok(batches.length>=2,`expected decoded frames, got ${batches.length}`);
    const fields=batches[0].frames[0].fields,raw=fields.filter(f=>f.kind==='raw');
    assert.deepEqual(raw.filter(f=>f.name.startsWith('GYRO')).map(f=>f.value),[-32768,0,32767]);
    assert.equal(raw.find(f=>f.name==='TIMESTAMP').value,100);assert.equal(batches[0].frames[0].timestampValid,true);assert.equal(batches[0].frames[0].crcOk,null);
    assert.ok(fields.some(f=>f.name==='GYRO_X'&&f.kind==='cal'));
    // The SDK does not promise to populate original raw packet bytes on every model.
    assert.ok(batches[0].frames[0].raw===null||batches[0].frames[0].raw instanceof Uint8Array);
    assert.equal((await c.stop()).status,'sdk-resolved');
  }finally{await c.close();}
  assert.equal(transport.connected,false);
});
