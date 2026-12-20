import {workerData,parentPort} from 'node:worker_threads';
import {connectThinkGearConnector,neuroSkyBatchToSignalBlock} from 'health-codec/local/neurosky';
import {SignalProcessor} from 'health-codec/processing';
import {openThinkGearConnector} from '../../src/neurosky.mjs';
let connection;
try{
  connection=await connectThinkGearConnector({...workerData,openPort:signal=>openThinkGearConnector({port:workerData.port,signal})});
  const batch=await connection.read(),block=neuroSkyBatchToSignalBlock(batch,{channels:['rawEeg'],startTimeMs:0,clockId:'synthetic-nominal',allowUnverifiedContinuity:true}),filtered=new SignalProcessor({channels:{rawEeg:[{type:'moving-average',samples:2}]}}).process(block),report=await connection.close();
  parentPort.postMessage({samples:batch.messages.map(m=>m.native.rawEeg),filtered:filtered.channels[0].values,report},[filtered.channels[0].values.buffer]);
}catch(error){await connection?.close();parentPort.postMessage({error:error.code??'worker'});}
