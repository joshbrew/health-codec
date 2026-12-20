import {pullDevice,type PullDeviceDefinition} from '../../api/pull.js';
import {metricKeys} from '../../api/local-utils.js';
import {healthAction} from '../../api/index.js';
import type {HealthMetric,HealthOperationContext,HealthSetupAction} from '../../api/types.js';
import {connectThinkGearSerial,type ThinkGearSerialOptions,type ThinkGearSerialConnection} from './serial.js';
import {connectThinkGearConnector,type ThinkGearConnectorOptions,type ThinkGearConnectorConnection} from './connector.js';
import {ThinkGearError,type NeuroSkyBatch,type ThinkGearSerialBatch,type ThinkGearConnectorBatch} from './models.js';
export type NeuroSkyProtocol='serial'|'connector';
export type NeuroSkyConnection<P extends NeuroSkyProtocol>=P extends 'serial'?ThinkGearSerialConnection:ThinkGearConnectorConnection;
export type NeuroSkyReading<P extends NeuroSkyProtocol>=P extends 'serial'?ThinkGearSerialBatch:ThinkGearConnectorBatch;
export type NeuroSkyRoute<P extends NeuroSkyProtocol>='raw'|'telemetry'|'power'|'all'|(P extends 'serial'?'heartRate'|'rrInterval':never);
type Options<P extends NeuroSkyProtocol>=P extends 'serial'?ThinkGearSerialOptions:ThinkGearConnectorOptions;
type Setup<P extends NeuroSkyProtocol>=Partial<Pick<Options<P>,'source'|'openPort'>>&(P extends 'connector'?{readonly authorization?:ThinkGearConnectorOptions['authorization']}:{});
type Routes<P extends NeuroSkyProtocol,M>={readonly [K in Extract<keyof M,HealthMetric>]:{read:(c:NeuroSkyConnection<P>)=>Promise<NeuroSkyReading<P>>;select:(b:NeuroSkyReading<P>)=>NeuroSkyReading<P>|undefined}};
export type NeuroSkyDeviceDefinition<P extends NeuroSkyProtocol,M>=Omit<PullDeviceDefinition<Setup<P>,NeuroSkyConnection<P>,NeuroSkyReading<P>,Routes<P,M>>,'setup'>&{setup(input:Setup<P>,context:HealthOperationContext):Promise<{readonly status:'ready';readonly session:NeuroSkyConnection<P>}|{readonly status:'action-required';readonly action:HealthSetupAction}>};
function matches(batch:NeuroSkyBatch,route:string){
  if(route==='all')return true;
  if(batch.protocol==='thinkgear-serial')return batch.packets.some(p=>p.rows.some(r=>route==='raw'?r.kind==='raw16'||r.kind==='raw8':route==='power'?r.kind==='powerFloat'||r.kind==='powerAsic':route==='heartRate'?r.kind==='heartRate':route==='rrInterval'?r.kind==='rrInterval':r.kind!=='raw16'&&r.kind!=='raw8'));
  return batch.messages.some(m=>route==='raw'?m.native.rawEeg!==undefined||m.native.rawEegMulti!==undefined:route==='power'?m.native.eegPower!==undefined:['poorSignalLevel','eSense','eegPower','blinkStrength','mentalEffort','familiarity'].some(k=>m.native[k]!==undefined));
}
/** Familiar mapped getters retain the exact serial/connector batch type. They select a batch containing the requested family; raw keeps all native fields in that interval.
 * Passive serial/TGSP output continues at its source. One pull consumer; disconnect closes only the owned link,not the global headset/recording.
 */
export function neuroskyDevice<const P extends NeuroSkyProtocol,const Mapping extends Partial<Record<HealthMetric,NeuroSkyRoute<P>>>>(protocol:P,mapping:Mapping,options:Partial<Omit<Options<P>,'signal'>>={}):NeuroSkyDeviceDefinition<P,Mapping>{
  if(!['serial','connector'].includes(protocol))throw new ThinkGearError('input');const pinned={...options,...(options.source?{source:{...options.source}}:{})},auth=(options as Partial<ThinkGearConnectorOptions>).authorization,hardware=(options as Partial<ThinkGearSerialOptions>).hardware;if(auth)Object.assign(pinned,{authorization:{...auth}});if(hardware)Object.assign(pinned,{hardware:{...hardware}});const keys=metricKeys(mapping),routes=Object.fromEntries(keys.map(key=>{const route=mapping[key as keyof Mapping];if(!['raw','telemetry','power','all',...(protocol==='serial'?['heartRate','rrInterval']:[])].includes(route as string))throw new ThinkGearError('input');return[key,{read:(c:NeuroSkyConnection<P>)=>c.read(),select:(b:NeuroSkyReading<P>)=>matches(b,route as string)?b:undefined}];})) as unknown as Routes<P,Mapping>;
  const base=pullDevice<Setup<P>,NeuroSkyConnection<P>,NeuroSkyReading<P>,Routes<P,Mapping>>({id:`neurosky:${protocol}`,transport:protocol==='serial'?'thinkgear-serial':'thinkgear-tcp-json',routes,
    async connect(input:Setup<P>,signal:AbortSignal){
      if(pinned.source&&input.source&&['targetUserId','connectionId','deviceId','transport'].some(k=>pinned.source![k as keyof typeof pinned.source]!==input.source![k as keyof typeof input.source]))throw new ThinkGearError('ownership');
      const values={...input,...pinned,source:pinned.source??input.source,openPort:pinned.openPort??input.openPort,signal} as Options<P>;if(!values.source||typeof values.openPort!=='function')throw new ThinkGearError('input');
      return (protocol==='serial'?connectThinkGearSerial(values as ThinkGearSerialOptions):connectThinkGearConnector(values as ThinkGearConnectorOptions)) as Promise<NeuroSkyConnection<P>>;
    },
  });
  return Object.freeze({...base,async setup(input:Setup<P>,context:HealthOperationContext){try{return await base.setup(input,context);}catch(error){if(error instanceof ThinkGearError&&error.code==='approval')return healthAction({kind:'native-permission',description:'Approve this application in the selected ThinkGear service, then start again.'});throw error;}}});
}
