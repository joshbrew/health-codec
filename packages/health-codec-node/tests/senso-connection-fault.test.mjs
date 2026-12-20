import test from 'node:test';import assert from 'node:assert/strict';
import threads from 'node:worker_threads';import{syncBuiltinESMExports}from'node:module';
import{connectSenso}from'health-codec-node/senso';
const original=threads.Worker;
for(const [index,mode]of['missing','hang','malformed'].entries())test('worker fault '+mode+' cannot release uncertain resource ownership',async()=>{
 let constructed=0;threads.Worker=class extends original{constructor(url,options){constructed++;super(new URL('./senso-worker-fault.mjs',import.meta.url),options);}};syncBuiltinESMExports();
 const options={protocol:'dk3',transport:'tcp',remote:{address:'127.0.0.1',port:12000+index},selection:{mac:'aa:bb:cc:dd:ee:ff',hand:'lh'},source:{targetUserId:'fault',connectionId:mode,deviceId:'fault'},closeTimeoutMs:100};
 try{
  const c=await connectSenso(options),started=Date.now(),r=await c.close();assert.equal(r.forced,true);assert.equal(r.socketClosed,false);assert.equal(r.workerExited,true);assert.ok(Date.now()-started<2000);assert.equal(r.workerTerminated,mode==='hang');
  await assert.rejects(connectSenso(options),{code:'quarantined'});assert.equal(constructed,1);
 }finally{threads.Worker=original;syncBuiltinESMExports();}
});
for(const[index,mode]of['output-missing','output-uncertain'].entries())test('output cleanup '+mode+' retains quarantine even with a socket-close receipt',async()=>{
 threads.Worker=class extends original{constructor(url,options){super(new URL('./senso-worker-fault.mjs',import.meta.url),options);}};syncBuiltinESMExports();
 const options={protocol:'driver',transport:'tcp',remote:{address:'127.0.0.1',port:12100+index},selection:{mac:'aa:bb:cc:dd:ee:ff',hand:'lh'},source:{targetUserId:'fault',connectionId:mode,deviceId:'fault'},output:{maxDurationMs:100,maxStrength:2,maxSourceAgeMs:1000,stopTimeoutMs:10},closeTimeoutMs:100};
 try{const c=await connectSenso(options),receipt=await c.close();assert.equal(receipt.forced,true);assert.equal(receipt.socketClosed,true);assert.equal(receipt.workerExited,true);await assert.rejects(connectSenso(options),{code:'quarantined'});}finally{threads.Worker=original;syncBuiltinESMExports();}
});
