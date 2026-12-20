import {parentPort,workerData} from 'node:worker_threads';
import {connectCortex,cortexBatchToSignalBlock} from 'health-codec/local/emotiv';
import {SignalProcessor} from 'health-codec/processing';
import {createCortexNodeSocketFactory} from '../../src/emotiv.mjs';
let connection;
try{
  let receive;const ready=new Promise(resolve=>{receive=resolve;});
  connection=await connectCortex({...workerData,createSocket:createCortexNodeSocketFactory({ca:workerData.ca}),onBatch:batch=>receive(batch)});
  await connection.subscribe(['eeg']);
  const batch=await ready,block=cortexBatchToSignalBlock(batch,{channels:['AF3','AF4'],unit:'uV'}),filtered=new SignalProcessor({channels:{AF3:[{type:'moving-average',samples:2}]}}).process(block),report=await connection.close();
  // Only selected numeric buffers cross threads; native processing/JSON stays in this worker.
  parentPort.postMessage({kind:batch.kind,samples:batch.samples.length,rate:block.sampleRateHz,first:block.channels[0].values,filtered:filtered.channels[0].values,report},[block.channels[0].values.buffer,filtered.channels[0].values.buffer]);
}catch(error){await connection?.close();parentPort.postMessage({error:error.code??'worker'});}
