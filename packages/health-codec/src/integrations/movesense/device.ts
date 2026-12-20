import { callbackDevice, type LocalCallbacks } from '../../api/callback.js';
import type { HealthMetric } from '../../api/types.js';
import { metricKeys } from '../../api/local-utils.js';
import { connectMovesense, type MovesenseOptions, type MovesenseConnection, type MovesenseCloseReport, type MovesenseResponse, type MovesenseSubscription } from './client.js';
import { MovesenseError, movesenseStream, type MovesenseReading, type MovesenseStream } from './protocol.js';
type Setup=Partial<Pick<MovesenseOptions,'source'|'expectedSerial'|'openLink'>>;
type Native<S> = S extends MovesenseStream<infer T> ? T : never;
/** Only mapped getters appear, with the selected firmware's exact native data hints. Common getter/stream completion unsubscribes; disconnect closes the owned link.
 * Host-pinned identity/link factory cannot be retargeted by request setup. Full typed GSP tools remain on .api.connection().
 */
export function movesenseDevice<const Mapping extends Partial<Record<HealthMetric,MovesenseStream<unknown>>>>(mapping:Mapping,options:Omit<MovesenseOptions,'source'|'expectedSerial'|'openLink'|'onReading'|'onError'|'signal'> & Setup={}){
  options={...options};const selected:Partial<Record<HealthMetric,MovesenseStream<unknown>>>=mapping,keys=metricKeys(mapping),streams=Object.fromEntries(keys.map(key=>{const stream=selected[key];if(!stream)throw new MovesenseError('input');return [key,movesenseStream({...stream})];}));
  type C=Omit<MovesenseConnection,'close'>&{close():Promise<void>;readonly lastCloseReport:MovesenseCloseReport|undefined};
  type Routes={ [K in Extract<keyof Mapping,HealthMetric>]:{select:(r:MovesenseReading)=>Native<Mapping[K]>|undefined;start:(c:C)=>Promise<void>;stop:(c:C)=>Promise<MovesenseResponse|undefined>} };
  const subscriptions=new WeakMap<C,MovesenseSubscription>();
  const routes=Object.fromEntries(keys.map(key=>[key,{select:(r:MovesenseReading)=>r.path===streams[key].path?r.native:undefined,start:async(c:C)=>{if(subscriptions.has(c))throw new MovesenseError('busy');subscriptions.set(c,await c.subscribe(streams[key]));},stop:async(c:C)=>{const subscription=subscriptions.get(c);if(subscription){const response=await subscription.unsubscribe();subscriptions.delete(c);return response;}}}])) as unknown as Routes;
  return callbackDevice<Setup,C,MovesenseReading,Routes>({id:'movesense',transport:'movesense-gsp',bufferWhileIdle:false,maxBufferedReadings:options.maxBufferedReadings,maxBufferedBytes:options.maxBufferedBytes,routes,
    retainedBytes:r=>r.payload.byteLength+r.packets.reduce((n,p)=>n+p.byteLength,0)+1024,
    async connect(input:Setup,callbacks:LocalCallbacks<MovesenseReading>,signal:AbortSignal):Promise<C>{
      if(options.expectedSerial&&input.expectedSerial&&options.expectedSerial!==input.expectedSerial||options.source&&input.source&&['targetUserId','connectionId','deviceId','transport'].some(k=>options.source![k as keyof typeof options.source]!==input.source![k as keyof typeof input.source]))throw new MovesenseError('identity');
      const source=options.source??input.source,expectedSerial=options.expectedSerial??input.expectedSerial,openLink=options.openLink??input.openLink;if(!source||!expectedSerial||!openLink)throw new MovesenseError('input');
      const connection=await connectMovesense({...options,source,expectedSerial,openLink,signal,onReading:callbacks.push,onError:callbacks.fail});let lastCloseReport:MovesenseCloseReport|undefined;
      return Object.freeze(Object.defineProperties({}, {...Object.getOwnPropertyDescriptors(connection),close:{value:async()=>{lastCloseReport=await connection.close();}},lastCloseReport:{get:()=>lastCloseReport}})) as C;
    },
  });
}
