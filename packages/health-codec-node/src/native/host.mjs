import { createSource } from 'health-codec';
import { BridgeFrameDecoder,decodeBridgeMessage,encodeBridgeMessage,bridgeBatchToSignalBlock } from 'health-codec/bridges';
import { defaults } from '../limits.mjs';
import {Worker} from 'node:worker_threads';
const deadline=new BigInt64Array(new SharedArrayBuffer(8));
const arm=ms=>{Atomics.store(deadline,0,process.hrtime.bigint()+BigInt(ms)*1000000n);Atomics.notify(deadline,0);};
arm(125000);
const watchdog=new Worker(new URL('./watchdog.mjs',import.meta.url),{workerData:deadline.buffer});watchdog.unref();
let callTimeoutMs=10000;
let session,initialized=false,closed=false,lastRequest=performance.now(),leaseMs=10000,processing,processor;
const decoder=new BridgeFrameDecoder();
async function write(message, pairedInput) {
  const frame=Buffer.from(encodeBridgeMessage(message, pairedInput));
  await new Promise((resolve,reject)=>process.stdout.write(frame,error=>error ? reject(error) : resolve()));
}
async function stop() { if(closed) return; closed=true; arm(2500); clearInterval(lease); try { session?.close(); } finally { session=undefined; } }
const lease=setInterval(()=>{ if(initialized && performance.now()-lastRequest>leaseMs) { try { void stop(); } finally { process.exit(0); } } },500); lease.unref();
let chain=Promise.resolve();
process.stdin.on('data',chunk=>{
  try { decoder.feed(chunk,frame=>{
    const message=decodeBridgeMessage(frame);
    chain=chain.then(async()=>{
      const {id,op}=message; lastRequest=performance.now();
      if(op==='init')callTimeoutMs=defaults(message.options).timeoutMs;
      arm(op==='close'?2500:callTimeoutMs+1000);
      try {
        if(closed) throw new Error('Native host closed');
        let result,batch,pairedInput;
        if(op==='init') {
          if(initialized) throw new Error('Native host already initialized'); initialized=true;
          const options=message.options; leaseMs=defaults(options).leaseMs;
          let native;
          if (options.kind === 'brainflow') native = await import('../integrations/brainflow/native.mjs');
          else if (['lsl', 'lsl-outlet', 'resolve-lsl'].includes(options.kind)) {
            native = await import('../integrations/lsl/native.mjs');
          } else throw new Error('Unknown native kind');
          if(options.kind==='resolve-lsl') result=native.resolveLsl(options);
          else {
            createSource(options.source);
            session=options.kind==='lsl' ? native.openLsl(options) : options.kind==='lsl-outlet' ? native.openLslOutlet(options) : options.kind==='brainflow' ? native.openBrainFlow(options) : (()=>{throw new Error('Unknown native kind');})();
            result={descriptors:session.descriptors};
            processing = options.processing;
            if (processing) {
              const { SignalProcessor } = await import('health-codec/processing');
              processor = new SignalProcessor(processing.filters);
              if (!processing.timing) throw new Error('Native DSP requires an explicit timing policy');
            }
          }
        } else if(op==='close') { await stop(); result={forced:false}; }
        else if(!session) throw new Error('Native session not initialized');
        else if(op==='read' || op==='readWithRaw') {
          const raw = session.read(message.preset);
          batch = raw;
          if (raw && processor) {
            const config = processing.timing[raw.streamId] ?? processing.timing['*'];
            if (!config) throw new Error('Missing timing policy for selected native stream');
            const output = processor.process(bridgeBatchToSignalBlock(raw, config, { shareTimestamps: true }), { inPlace: true });
            batch = { ...raw, sampleRateHz: output.sampleRateHz, channels: output.channels, processing: output.processing };
            // Ordinary replies remain one frame; pairs reuse the same bounded binary framing for each view.
            if (op === 'readWithRaw') {
              await write({ id, batch: raw, hasProcessed: true });
              if (message.compactTimestamps === true) pairedInput = raw;
            }
          }
          if(!batch) result=null;
        } else if(op==='clockCorrection' && session.clockCorrection) result=session.clockCorrection();
        else if(op==='clock' && session.clock) result=session.clock();
        else if(op==='hasConsumers' && session.hasConsumers) result=session.hasConsumers();
        else if(op==='push' && session.push) result=session.push(message.batch);
        else if(op==='insertMarker' && session.insertMarker) result=session.insertMarker(message.value,message.preset);
        else throw new Error('Unsupported native operation');
        await write({id,...(batch ? {batch} : {result})}, pairedInput);
        lastRequest=performance.now(); // Lease measures idle time, excluding an active bounded SDK call.
        arm(leaseMs+1000);
        if(op==='close' || message.options?.kind==='resolve-lsl') process.exit(0);
      } catch(error) {
        let cleanupError;
        // Read/FFI/serialization/processing failures stop acquisition; no silently damaged active session.
        try { await stop(); } catch(e) { cleanupError=e.message; }
        await write({id,error:{message:error.message,...(error.code ? {code:error.code} : {}),...(cleanupError ? {cleanupError} : {})}}).catch(()=>{});
        process.exit(1);
      }
    });
  }); } catch { void stop().finally(()=>process.exit(1)); }
});
process.stdin.on('end',()=>{ void stop().finally(()=>process.exit(0)); });
process.stdin.on('error',()=>{ void stop().finally(()=>process.exit(1)); });
