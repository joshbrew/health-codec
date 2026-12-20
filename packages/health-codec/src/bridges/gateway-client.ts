import { decodeBridgeMessage,encodeBridgeMessage,MAX_BRIDGE_FRAME_BYTES,pairBridgeBatches } from './protocol.js';
import type { BridgeBatch,BridgeRead,GatewayOptions } from './types.js';
/** Can run in a dedicated worker. Paired reads consume at most two bounded responses. */
export class GatewayConnection {
  readonly ready: Promise<any>;
  private socket: WebSocket;
  private pending?: { id: number; op: string; input?: BridgeBatch; resolve: (value: any)=>void; reject:(error:Error)=>void; timer:ReturnType<typeof setTimeout> };
  private nextId=0; private stopped=false; private timeoutMs:number;
  constructor(options: GatewayOptions, action:'list'|'open', streamId?: string) {
    const url=new URL(options.url);
    if(!['ws:','wss:'].includes(url.protocol) || url.hostname!=='127.0.0.1' || url.pathname!=='/health-codec' || !url.port || url.search || url.hash || url.username || url.password) throw new Error('Use the explicit loopback health-codec gateway URL');
    if(typeof options.token!=='string' || options.token.length<32 || options.token.length>256) throw new Error('Invalid gateway token');
    this.timeoutMs=options.timeoutMs??10000;
    if(!Number.isSafeInteger(this.timeoutMs) || this.timeoutMs<100 || this.timeoutMs>120000) throw new Error('Invalid gateway timeout');
    this.socket=new WebSocket(url); this.socket.binaryType='arraybuffer';
    this.socket.addEventListener('message',event=>{
      try {
        if(!(event.data instanceof ArrayBuffer) || event.data.byteLength>MAX_BRIDGE_FRAME_BYTES) throw new Error('Gateway binary frame required');
        const p = this.pending;
        const message = decodeBridgeMessage(event.data, p?.input);
        if(!p || p.id!==message.id) throw new Error('Unrequested gateway response');
        let result = message.batch ?? message.result;
        if (!message.error && p.op === 'readWithRaw') {
          if (p.input) result = pairBridgeBatches(p.input, message);
          else if (message.hasProcessed === true) {
            if (!message.batch) throw new Error('Paired gateway reply omitted its input batch');
            p.input = message.batch;
            return;
          } else {
            if (!message.batch && message.result !== null) throw new Error('Invalid paired gateway reply');
            result = message.batch ? { raw: message.batch } : null;
          }
        }
        this.pending=undefined;clearTimeout(p.timer);
        if(message.error) {
          const { message: text, code } = message.error;
          p.reject(Object.assign(new Error(text), {
            ...(typeof code === 'string' && /^[A-Za-z0-9._-]{1,64}$/.test(code) ? { code } : {}),
          }));
        } else p.resolve(result);
      } catch(error) {this.close(error as Error);}
    });
    this.socket.addEventListener('error',()=>this.close(new Error('Gateway connection failed')));
    this.socket.addEventListener('close',()=>this.close(new Error('Gateway disconnected')));
    this.ready=new Promise<void>((resolve,reject)=>{
      const timer=setTimeout(()=>{reject(new Error('Gateway connection deadline exceeded'));this.close();},this.timeoutMs);
      this.socket.addEventListener('open',()=>{clearTimeout(timer);resolve();},{once:true});
      this.socket.addEventListener('close',()=>{clearTimeout(timer);reject(new Error('Gateway closed before connection'));},{once:true});
    }).then(()=>this.request('auth',{token:options.token,action,streamId}));
    void this.ready.catch(()=>{});
  }
  get closed() {return this.stopped;}
  request(op:string,payload:Record<string,unknown>={}):Promise<any> {
    if(this.stopped || this.socket.readyState!==WebSocket.OPEN) return Promise.reject(new Error('Gateway connection closed'));
    if(this.pending) return Promise.reject(new Error('Gateway request already pending'));
    const id=++this.nextId;let frame:ArrayBuffer;
    try {frame=encodeBridgeMessage({id,op,...payload});} catch(error) {return Promise.reject(error);}
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>this.close(new Error('Gateway response deadline exceeded')),this.timeoutMs);
      this.pending={id,op,resolve,reject,timer};
      try {this.socket.send(frame);} catch(error) {this.close(error as Error);}
    });
  }
  async read(preset?:number):Promise<BridgeBatch|null> {await this.ready;return this.request('read',preset===undefined?{}:{preset});}
  /** Request host-side paired batches. The stream must allow readWithRaw. */
  async readWithRaw(preset?: number): Promise<BridgeRead | null> {
    await this.ready;
    return this.request('readWithRaw', { preset, compactTimestamps: true });
  }
  close(error=new Error('Gateway closed')) {
    if(this.stopped)return;this.stopped=true;
    if(this.pending){clearTimeout(this.pending.timer);this.pending.reject(error);this.pending=undefined;}
    this.socket.close();
  }
}
export async function listGatewayStreams(options:GatewayOptions):Promise<{id:string;name:string;operations:readonly string[]}[]> {
  const connection=new GatewayConnection(options,'list');try {return await connection.ready;} finally {connection.close();}
}
