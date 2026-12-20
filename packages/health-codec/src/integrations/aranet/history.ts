import{AranetError,type AranetModel}from'./types.js';
import type{AranetHistoryParameter,AranetHistoryValue,AranetHistoryFrame,AranetHistoryOptions,AranetHistoryPage}from'./history-types.js';
import type{SourceIdentity}from'../../core/index.js';
import{aranetQuantity,aranetTemperature,aranetPressure,aranetHumidity2}from'./quantity.js';
const definitions={temperature:{code:1,width:2},humidity:{code:2,width:1},pressure:{code:3,width:2},co2:{code:4,width:2},humidity2:{code:5,width:2},doseRate:{code:8,width:3},doseTotal:{code:9,width:8},radon:{code:10,width:4}}as const;
export const aranetHistoryParameters=Object.freeze(Object.fromEntries(Object.entries(definitions).map(([k,v])=>[k,Object.freeze({...v})])))as Readonly<typeof definitions>;
export function aranetHistoryParameter<M extends AranetModel>(model:M,parameter:AranetHistoryParameter<M>):void{
  const allowed:Record<AranetModel,readonly string[]>={aranet4:['temperature','humidity','pressure','co2'],aranet2:['temperature','humidity2'],radiation:['doseRate','doseTotal'],'radon-plus':['temperature','humidity2','pressure','radon'],'radon-one':['pressure','radon']};
  if(!Object.hasOwn(allowed,model)||!allowed[model].includes(parameter))throw new AranetError('input');
}
const integer=(n:number,min:number,max:number)=>{if(!Number.isSafeInteger(n)||n<min||n>max)throw new AranetError('input');return n;};
/** v2 read-based transfer command:0x61,parameter,u16LE one-based start. No setting/calibration write. */
export function aranetHistoryCommand(parameter:AranetHistoryParameter,startIndex=1):Uint8Array{
  if(!Object.hasOwn(definitions,parameter))throw new AranetError('input');integer(startIndex,1,65535);const b=Uint8Array.of(0x61,definitions[parameter].code,startIndex&255,startIndex>>8);return b;
}
/** Strict bounded v2 header/count/stride decoder. Trailing bytes remain raw;only declared values are interpreted.
 * Dose-rate history words use10nSv/h units plus a padding byte;current GATT/advertisement rate formats differ.
 */
export function decodeAranetHistory<P extends AranetHistoryParameter>(parameter:P,input:Uint8Array):AranetHistoryFrame<P>{
  if(!Object.hasOwn(definitions,parameter))throw new AranetError('input');if(!(input instanceof Uint8Array)||input.byteLength<10||input.byteLength>512)throw new AranetError('format');
  const raw=input.slice(),v=new DataView(raw.buffer),d=definitions[parameter],header={parameterCode:v.getUint8(0),intervalSeconds:v.getUint16(1,true),totalReadings:v.getUint16(3,true),ageSeconds:v.getUint16(5,true),startIndex:v.getUint16(7,true),count:v.getUint8(9)},used=10+header.count*d.width;
  if(header.parameterCode!==d.code||used>raw.length||header.count>0&&(header.startIndex<1||header.startIndex+header.count-1>header.totalReadings))throw new AranetError('format');
  const values:AranetHistoryValue<P>[]=[];
  for(let i=0,o=10;i<header.count;i++,o+=d.width){let value:unknown;
    if(parameter==='doseTotal'){const word=v.getBigUint64(o,true),valid=(word&0x8000000000000000n)===0n;value={raw:word,value:valid?word:null,valid,unit:'nSv'};}
    else{const word=d.width===1?v.getUint8(o):d.width===4?v.getUint32(o,true):v.getUint16(o,true);
      value=parameter==='temperature'?aranetTemperature(word):parameter==='pressure'?aranetPressure(word):parameter==='humidity2'?aranetHumidity2(word):parameter==='humidity'?aranetQuantity(word,'%'):parameter==='co2'?aranetQuantity(word,'ppm',1,(word&0x8000)!==0):parameter==='doseRate'?{raw:word,value:word&0x8000?null:word*10,unit:'nSv/h',valid:!(word&0x8000)}:aranetQuantity(word,'Bq/m3',1,word>=0x1f00);
    }values.push(value as AranetHistoryValue<P>);
  }
  return{protocol:'v2',parameter,header,values,raw,trailingBytes:raw.subarray(used)};
}
export interface AranetHistorySession{
  readonly model:AranetModel;readonly source:Readonly<SourceIdentity>;readonly signal:AbortSignal;
  acquire():void;release():void;check():void;clock():number;
  write(command:Uint8Array):Promise<void>;read():Promise<Uint8Array>;close():unknown;
}
/** Holds one transaction lease across yields;one native page per consumer demand,no prefetch/history accumulation.
 * Protocol-relative index/age/interval are preserved;no fabricated atomic snapshot or UTC timestamps.
 */
export async function* streamAranetHistory<P extends AranetHistoryParameter>(session:AranetHistorySession,parameter:P,input:AranetHistoryOptions={}):AsyncGenerator<AranetHistoryPage<P>>{
  if(!input||typeof input!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(input)))throw new AranetError('input');const fields:Record<string,unknown>={},allowed=['startIndex','endIndex','maxRecords','maxPages','maxBytes','maxEmptyPages','idlePollMs','timeoutMs','signal'];
  for(const key of Reflect.ownKeys(input)){const d=Object.getOwnPropertyDescriptor(input,key)!;if(typeof key!=='string'||!allowed.includes(key)||!d.enumerable||!('value'in d))throw new AranetError('input');fields[key]=d.value;}const o=fields as AranetHistoryOptions;
  const start=integer(o.startIndex??1,1,65535),end=o.endIndex===undefined?undefined:integer(o.endIndex,start,65535),maxRecords=integer(o.maxRecords??4096,1,65535),maxPages=integer(o.maxPages??256,1,10000),maxBytes=integer(o.maxBytes??1048576,10,67108864),maxEmpty=integer(o.maxEmptyPages??20,0,100),idle=integer(o.idlePollMs??100,10,1000),timeout=integer(o.timeoutMs??15000,1,120000);
  if(o.signal!==undefined&&!(o.signal instanceof AbortSignal)||end!==undefined&&end-start+1>maxRecords)throw new AranetError('input');aranetHistoryParameter(session.model,parameter);session.check();if(o.signal?.aborted)throw new AranetError('aborted');session.acquire();
  let failed=false,pages=0,bytes=0,empty=0,expected=start,total:number|undefined,interval:number|undefined,lastAge:number|undefined,target=end;const began=performance.now();
  const abort=()=>{failed=true;void session.close();},check=()=>{if(o.signal?.aborted||session.signal.aborted)throw new AranetError('aborted');session.check();if(performance.now()-began>timeout)throw new AranetError('deadline');};
  o.signal?.addEventListener('abort',abort,{once:true});
  const pending=<T>(promise:Promise<T>)=>new Promise<T>((resolve,reject)=>{let settled=false;const finish=(e?:AranetError,v?:T)=>{if(settled)return;settled=true;clearTimeout(timer);session.signal.removeEventListener('abort',cancel);e?reject(e):resolve(v as T);},cancel=()=>finish(new AranetError('aborted')),timer=setTimeout(()=>finish(new AranetError('deadline')),Math.max(0,timeout-(performance.now()-began)));session.signal.addEventListener('abort',cancel,{once:true});promise.then(v=>finish(undefined,v),e=>finish(e instanceof AranetError?e:new AranetError('transport')));if(session.signal.aborted)cancel();});
  const pause=()=>new Promise<void>((resolve,reject)=>{const finish=(error?:AranetError)=>{clearTimeout(timer);session.signal.removeEventListener('abort',cancel);error?reject(error):resolve();},cancel=()=>finish(new AranetError('aborted')),timer=setTimeout(()=>finish(),idle);session.signal.addEventListener('abort',cancel,{once:true});if(session.signal.aborted)cancel();});
  try{
    for(;;){check();if(++pages>maxPages)throw new AranetError('capacity');await pending(session.write(aranetHistoryCommand(parameter,expected)));check();const raw=await pending(session.read());check();bytes+=raw.byteLength;if(bytes>maxBytes)throw new AranetError('capacity');
      if(raw.length<10||raw.length>512)throw new AranetError('format');
      if(raw[0]!==definitions[parameter].code){if(++empty>maxEmpty)throw new AranetError('capacity');await pending(pause());continue;}
      const frame=decodeAranetHistory(parameter,raw),h=frame.header;
      if(h.count===0&&h.totalReadings!==0){if(++empty>maxEmpty)throw new AranetError('capacity');await pending(pause());continue;}
      if(total===undefined){total=h.totalReadings;interval=h.intervalSeconds;target=Math.min(end??total,total);if(total>0&&(start>total||target-start+1>maxRecords))throw new AranetError('capacity');}
      else if(h.totalReadings!==total||h.intervalSeconds!==interval||lastAge!==undefined&&h.ageSeconds<lastAge)throw new AranetError('snapshot');
      lastAge=h.ageSeconds;empty=0;
      if(h.count>0&&h.startIndex!==expected)throw new AranetError('snapshot');
      const count=total===0?0:Math.min(h.count,target!-expected+1);if(count<0)throw new AranetError('format');const done=total===0||expected+count-1>=target!,receivedTimeMs=session.clock();if(!Number.isFinite(receivedTimeMs))throw new AranetError('input');
      yield{source:session.source,receivedTimeMs,parameter,values:frame.values.slice(0,count),startIndex:expected,count,done,frame};
      expected+=count;if(done)return;
    }
  }catch(e){failed=true;void session.close();throw e instanceof AranetError?e:new AranetError('transport');}
  finally{o.signal?.removeEventListener('abort',abort);session.release();if(failed)void session.close();}
}
