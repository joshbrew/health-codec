import {parentPort} from 'node:worker_threads';
import {connectThinkGearSerial,neuroSkyBatchToSignalBlock} from '../../dist/local/neurosky.js';
import {openSerialBytePort} from '../../dist/local/serial-port.js';
import {SignalProcessor} from '../../dist/processing/index.js';
import {neuroSource,rawPacket,serialNative} from './neurosky-fixture.mjs';
const {native}=serialNative();const connection=await connectThinkGearSerial({source:neuroSource,sampleRateHz:512,batchSamples:4,openPort:signal=>openSerialBytePort(native,{baudRate:57600,signal})});
native.enqueue(Uint8Array.from([10,20,30,40].flatMap(n=>[...rawPacket(n)])));
const batch=await connection.read(),block=neuroSkyBatchToSignalBlock(batch,{channels:['raw16'],startTimeMs:0,clockId:'synthetic-nominal',allowUnverifiedContinuity:true}),filtered=new SignalProcessor({channels:{raw16:[{type:'moving-average',samples:2}]}}).process(block),report=await connection.close();
parentPort.postMessage({raw:batch.raw16,filtered:filtered.channels[0].values,source:batch.source,report},[batch.raw16.buffer,filtered.channels[0].values.buffer]);
