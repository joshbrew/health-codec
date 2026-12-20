import type { BridgeBatch,BridgeDescriptor,BridgeRead,GatewayOptions,BridgeClockCorrection } from './types.js';
import type { ProcessorOptions } from '../processing/index.js';
export interface GatewayProcessing {filters:ProcessorOptions;timing:Record<string,{channels:readonly string[];sampleRateHz:number;toleranceMs:number;originSeconds:number}>}
export interface BrowserGatewayRead extends BridgeRead {
  /** Complete native batch when the stream allows paired reads. Otherwise the batch received through ordinary read. */
  readonly raw: BridgeBatch;
  /** Selected waveform channels after host or browser DSP, when available. */
  readonly processed?: BridgeBatch;
}
/** The worker owns WebSocket, binary parsing and optional DSP; UI receives transferable batches. */
export function createBrowserGatewaySession(options:GatewayOptions & {streamId:string;processing?:GatewayProcessing;workerUrl?:URL}) {
  if(typeof options.streamId!=='string' || !options.streamId.length || options.streamId.length>1024)throw new Error('Configured gateway streamId required');
  const worker=new Worker(options.workerUrl??new URL('../workers/gateway-browser.js',import.meta.url),{type:'module',name:'health-codec-native-gateway'});
  let nextId=0,closed=false,pending:{id:number;resolve:(value:any)=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>}|undefined;
  const close=(error=new Error('Browser gateway session closed'))=>{if(closed)return;closed=true;if(pending){clearTimeout(pending.timer);pending.reject(error);pending=undefined;}worker.terminate();};
  worker.onmessage=event=>{
    const message=event.data,p=pending;if(!p || p.id!==message.id)return;
    pending=undefined;clearTimeout(p.timer);
    if (message.error) {
      const { message: text, code } = message.error;
      p.reject(Object.assign(new Error(text), typeof code === 'string' ? { code } : {}));
      close();
    } else p.resolve(message.result);
  };
  worker.onerror=()=>close(new Error('Browser gateway worker failed'));
  worker.onmessageerror=()=>close(new Error('Browser gateway worker message failed'));
  const request=(op:string,payload:Record<string,unknown>={})=>{
    if(closed)return Promise.reject(new Error('Browser gateway session closed'));if(pending)return Promise.reject(new Error('Browser gateway request already pending'));
    const id=++nextId;
    return new Promise<any>((resolve,reject)=>{
      const timer=setTimeout(()=>close(new Error('Browser gateway worker deadline exceeded')),options.timeoutMs??10000);pending={id,resolve,reject,timer};
      try {worker.postMessage({id,op,...payload});}catch(error){pending=undefined;clearTimeout(timer);reject(error);}
    });
  };
  const ready:Promise<{descriptors:BridgeDescriptor[];source:BridgeBatch['source'];operations:string[]}>=request('init',{options:{url:options.url,token:options.token,timeoutMs:options.timeoutMs},streamId:options.streamId,processing:options.processing});void ready.catch(()=>{});
  return {ready,get closed(){return closed;},async read(preset?:number):Promise<BridgeBatch|null>{await ready;return request('read',preset===undefined?{}:{preset});},
    /** Pull once and return both views of the same batch. Shares the cursor and filter state with read(). */
    async readWithRaw(preset?:number):Promise<BrowserGatewayRead|null>{await ready;return request('readWithRaw',preset===undefined?{}:{preset});},
    async clockCorrection():Promise<BridgeClockCorrection>{await ready;return request('clockCorrection');},async clock():Promise<number>{await ready;return request('clock');},async hasConsumers():Promise<boolean>{await ready;return request('hasConsumers');},
    async push(batch:BridgeBatch):Promise<{samples:number}>{await ready;return request('push',{batch});},async insertMarker(value:number,preset?:number):Promise<{inserted:true}>{await ready;return request('insertMarker',{value,...(preset===undefined?{}:{preset})});},
    close(){close();}
  };
}
