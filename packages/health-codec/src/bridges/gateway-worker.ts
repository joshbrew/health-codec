import { GatewayConnection } from './gateway-client.js';
import { bridgeBatchToSignalBlock } from './timing.js';
import type { SignalProcessor } from '../processing/index.js';
import type { GatewayProcessing } from './browser.js';
import type { BridgeBatch, BridgeRead } from './types.js';
let connection: GatewayConnection | undefined;
let stopped = false, busy = false;
let filtering: { processor: SignalProcessor; timing: GatewayProcessing['timing'] } | undefined;
let hostPairs = false;
function transferBatch(transfer: Set<ArrayBufferLike>, batch: BridgeBatch) {
  transfer.add(batch.timestamps.buffer);
  for (const { values } of batch.channels) {
    if (ArrayBuffer.isView(values)) transfer.add(values.buffer);
  }
}
const port=self as any;
port.onmessage=async(event:MessageEvent)=>{
  const {id,op,...payload}=event.data;
  if(op==='close'){stopped=true;connection?.close();port.postMessage({id,result:{closed:true}});return;}
  if(stopped || busy){port.postMessage({id,error:{message:stopped?'Gateway worker closed':'Gateway worker busy'}});return;}
  busy=true;
  try {
    let result;
    const transfer = new Set<ArrayBufferLike>();
    if(op==='init') {
      if(connection)throw new Error('Gateway worker already initialized');
      const processing: GatewayProcessing | undefined = payload.processing;
      if (processing) {
        const { SignalProcessor } = await import('../processing/index.js');
        if (stopped) return;
        filtering = { processor: new SignalProcessor(processing.filters), timing: processing.timing };
      }
      connection=new GatewayConnection(payload.options,'open',payload.streamId);
      result=await connection.ready;
      hostPairs = result.operations?.includes('readWithRaw') === true;
    } else {
      if(!connection)throw new Error('Gateway worker not initialized');
      const includeRaw = op === 'readWithRaw';
      const fetchPair = includeRaw && hostPairs;
      result = fetchPair ? await connection.readWithRaw(payload.preset) :
        await connection.request(includeRaw ? 'read' : op, payload);
      if ((op === 'read' || includeRaw) && result) {
        const pair: BridgeRead = fetchPair ? result : { raw: result };
        const { raw } = pair;
        let { processed } = pair;
        if (filtering) {
          if (processed) throw new Error('Select either host or browser DSP for paired gateway reads');
          const policy = filtering.timing[raw.streamId] ?? filtering.timing['*'];
          if (!policy) throw new Error('Missing browser DSP timing policy');
          const dense = bridgeBatchToSignalBlock(raw, policy, { shareTimestamps: includeRaw });
          const output = filtering.processor.process(dense, { inPlace: true });
          processed = { ...raw, timestamps: dense.bridge.timestamps, sampleRateHz: output.sampleRateHz,
            channels: output.channels, processing: output.processing };
        }
        if (processed) transferBatch(transfer, processed);
        if (includeRaw || !processed) transferBatch(transfer, raw);
        result = includeRaw ? { raw, ...(processed ? { processed } : {}) } : processed ?? raw;
      }
    }
    if(stopped)return;
    port.postMessage({id,result},[...transfer]);
  } catch(error) {
    const cause = error instanceof Error ? error as Error & { code?: string } : new Error('Gateway worker failed');
    connection?.close();
    stopped = true;
    port.postMessage({ id, error: { message: cause.message, ...('code' in cause ? { code: cause.code } : {}) } });
  } finally {busy=false;}
};
