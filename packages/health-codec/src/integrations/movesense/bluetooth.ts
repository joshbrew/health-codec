import type { DeviceBluetooth, DeviceHandle, DeviceGatt, DeviceCharacteristic } from '../../transports/bluetooth/types.js';
import { MovesenseError, movesenseBytes, movesenseInteger, movesenseUuids } from './protocol.js';
import type { MovesenseLink } from './client.js';
export interface MovesenseBleOptions {
  readonly device?: DeviceHandle; readonly bluetooth?: DeviceBluetooth; readonly signal?: AbortSignal;
  /** ATT value limit (MTU-3), default20. Only raise using verified negotiated native MTU/platform evidence. */
  readonly maxWriteBytes?: number; readonly operationTimeoutMs?: number;
}
const owners=new Map<string,object>();
/** Fresh exclusively owned browser/Capacitor structural GATT connection. User gesture chooser unless device supplied. No scan loop, auto reconnect or runtime BLE dependency. */
export async function openMovesenseBle(options:MovesenseBleOptions,onPacket:(bytes:Uint8Array)=>void,onError:(error?:unknown)=>void):Promise<MovesenseLink>{
  options={...options};const timeout=movesenseInteger(options.operationTimeoutMs??10000,1,60000),maxWriteBytes=movesenseInteger(options.maxWriteBytes??20,20,512),token={};
  let device:DeviceHandle|undefined,gatt:DeviceGatt|undefined,notify:DeviceCharacteristic|undefined,write:DeviceCharacteristic|undefined,closed=false,writing=false,notifications=false,owned=false,closing:Promise<{forced:boolean}>|undefined;
  const pending=new Set<Promise<unknown>>(),cancels=new Set<(e:MovesenseError)=>void>();
  const track=<T>(p:Promise<T>)=>{pending.add(p);void p.finally(()=>pending.delete(p)).catch(()=>{});return p;};
  const check=()=>{if(closed||options.signal?.aborted)throw new MovesenseError(options.signal?.aborted?'aborted':'closed');};
  const bounded=<T>(p:Promise<T>)=>new Promise<T>((resolve,reject)=>{let done=false;const finish=(e?:MovesenseError,v?:T)=>{if(done)return;done=true;clearTimeout(timer);cancels.delete(cancel);e?reject(e):resolve(v as T);},cancel=(e:MovesenseError)=>finish(e),timer=setTimeout(()=>{finish(new MovesenseError('deadline'));void close();},timeout);cancels.add(cancel);track(p).then(v=>finish(undefined,v),()=>finish(new MovesenseError('transport')));});
  const listener=()=>{if(closed)return;try{const v=notify?.value;if(!(v instanceof DataView)||!(v.buffer instanceof ArrayBuffer)||!v.byteLength||v.byteLength>512)throw new MovesenseError('format');onPacket(new Uint8Array(v.buffer,v.byteOffset,v.byteLength));}catch(e){onError(e);}};
  const disconnected=()=>{if(!closed){onError(new MovesenseError('transport'));void close();}};
  const abort=()=>{onError(new MovesenseError('aborted'));void close();};
  async function close():Promise<{forced:boolean}>{
    if(closing)return closing;closed=true;options.signal?.removeEventListener('abort',abort);device?.removeEventListener('gattserverdisconnected',disconnected);notify?.removeEventListener('characteristicvaluechanged',listener);
    for(const cancel of [...cancels])cancel(new MovesenseError('closed'));
    closing=(async()=>{let forced=false;
      // Disconnect first to unblock uncancelable GATT calls; protocol-level unsubscribe belongs to connectMovesense.close().
      if(owned){try{(gatt??device?.gatt)?.disconnect();}catch{forced=true;}}
      const settled=Promise.allSettled([...pending]);let timer:ReturnType<typeof setTimeout>|undefined;
      const done=await Promise.race([settled.then(()=>true),new Promise<false>(resolve=>{timer=setTimeout(()=>resolve(false),Math.min(timeout,2000));})]);clearTimeout(timer);if(!done)forced=true;
      if(owned&&device){try{(gatt??device.gatt)?.disconnect();}catch{forced=true;}if((gatt??device.gatt)?.connected)forced=true;if(!forced&&owners.get(device.id)===token)owners.delete(device.id);}
      return {forced};
    })();return closing;
  }
  options.signal?.addEventListener('abort',abort,{once:true});
  try{
    check();const bluetooth=options.bluetooth??(typeof navigator==='undefined'?undefined:(navigator as Navigator&{bluetooth?:DeviceBluetooth}).bluetooth);
    if(!options.device&&(!bluetooth||!options.bluetooth&&!globalThis.isSecureContext))throw new MovesenseError('unsupported');
    device=options.device??await bounded(bluetooth!.requestDevice({filters:[{namePrefix:'Movesense'}],optionalServices:[movesenseUuids.service]}));check();
    if(!device.gatt||typeof device.id!=='string'||!device.id||device.gatt.connected||owners.has(device.id))throw new MovesenseError('ownership');owners.set(device.id,token);owned=true;
    device.addEventListener('gattserverdisconnected',disconnected);
    gatt=await bounded(Promise.resolve().then(async()=>{check();const value=await device!.gatt!.connect();if(closed){value.disconnect();throw new MovesenseError('closed');}return value;}));check();
    const service=await bounded(gatt!.getPrimaryService(movesenseUuids.service));check();write=await bounded(service.getCharacteristic(movesenseUuids.write));check();notify=await bounded(service.getCharacteristic(movesenseUuids.notify));check();
    notify.addEventListener('characteristicvaluechanged',listener);await bounded(notify.startNotifications());notifications=true;check();
    return Object.freeze({ready:Promise.resolve(),get closed(){return closed;},maxWriteBytes,
      async write(bytes:Uint8Array){check();movesenseBytes(bytes,maxWriteBytes);if(bytes.length<2)throw new MovesenseError('input');if(writing)throw new MovesenseError('busy');const own=bytes.slice();writing=true;try{await bounded(Promise.resolve().then(()=>{check();return write!.writeValueWithResponse(own);}));check();}catch(e){onError(e);void close();throw e;}finally{writing=false;}},
      async close(){
        // Native notification teardown before disconnect when no other native call is pending.
        if(!closed&&notifications&&notify&&!pending.size){notifications=false;try{await bounded(notify.stopNotifications());}catch{}}
        return close();
      },
    });
  }catch(error){await close();throw error instanceof MovesenseError?error:new MovesenseError('transport');}
}
