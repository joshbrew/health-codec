// Offline callback-to-common-handle example. All samples are synthetic; no hardware, network or storage.
import assert from 'node:assert/strict';
import {createHealthApi} from '../dist/api/index.js';
import {callbackDevice} from '../dist/api/local.js';

let produced=0,credited=0,stops=0,closes=0;
const optical=callbackDevice({
  id:'synthetic-optical',transport:'serial',bufferWhileIdle:false,
  maxBufferedReadings:1,maxBufferedBytes:4096,
  retainedBytes:raw=>raw.red.buffer.byteLength+raw.infrared.buffer.byteLength+512,
  async connect(input,events,signal){
    const connection={closed:false,running:false,generation:0,clockId:input.clockId,
      start(){
        this.running=true;const generation=++this.generation;
        // A real adapter subscribes to its native device and awaits events.push for each block.
        queueMicrotask(async()=>{try{
          while(this.running&&!this.closed&&this.generation===generation){
            const raw={red:new Int32Array([10,-5,0]),infrared:new Int32Array([11,-4,1]),sampleIndex:produced++*3,clockId:this.clockId};
            await events.push(raw);credited++;
          }
        }catch(error){events.fail(error);}});
      },
      stop(){this.running=false;this.generation++;return {stops:++stops};},
      close(){if(this.closed)return;this.closed=true;this.stop();closes++;signal.removeEventListener('abort',aborted);},
    };
    const aborted=()=>connection.close();signal.addEventListener('abort',aborted,{once:true});
    return connection;
  },
  routes:{ppg:{select:raw=>raw,start:connection=>connection.start(),stop:connection=>connection.stop()}},
});
const health=createHealthApi({optical}),device=health.device('optical');
try{
  assert.equal((await device.setup({clockId:'synthetic-sample-clock'})).status,'ready');
  const first=await device.getPpg();assert.equal(first.status,'ok');assert.strictEqual(first.raw,first.data.ppg);
  const stream=device.stream('ppg');
  for(let n=0;n<2;n++){
    const result=(await stream.next()).value;assert.equal(result.status,'ok');assert.strictEqual(result.raw,result.data.ppg);
    assert.equal(device.api.bufferStats().retainedReadings,1);
    // This block's producer credit remains held while the consumer processes it.
    assert.equal(produced-credited,1);
  }
  await stream.return();
  assert.equal(device.api.connection().closed,false);
  assert.equal(device.api.bufferStats().retainedReadings,0);
  assert.equal((await device.getSleep()).status,'unsupported');
}finally{await health.close();}
assert.equal(closes,1);assert.equal(produced,3);assert.equal(credited,3);
console.log(JSON.stringify({mode:'synthetic-offline',blocks:produced,credited,closes,rawIdentity:'preserved',retainedReadings:device.api.bufferStats().retainedReadings}));
