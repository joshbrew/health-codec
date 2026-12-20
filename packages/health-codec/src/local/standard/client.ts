import { createSource, type SourceIdentity } from '../../core/index.js';
import { receipt } from './values.js';
import type { StandardBleProfile, StandardBleValue, StandardBleFeatures } from './profiles.js';
import {encodeRecordAccessQuery,decodeRecordAccessResponse} from './records.js';
import type {RecordAccessQuery,RecordAccessResponse} from './records.js';

/** Structural Web Bluetooth surface; an explicit native bridge can implement the same operations. */
export interface StandardBleCharacteristic extends EventTarget {
  readonly value?: DataView;
  readValue(): Promise<DataView>;
  startNotifications(): Promise<unknown>;
  stopNotifications(): Promise<unknown>;
  writeValueWithResponse?(value:Uint8Array):Promise<void>;
}
export interface StandardBleService { getCharacteristic(uuid: string): Promise<StandardBleCharacteristic> }
export interface StandardBleGatt {
  readonly connected: boolean;
  connect(): Promise<StandardBleGatt>;
  getPrimaryService(uuid: string): Promise<StandardBleService>;
  disconnect(): void;
}
export interface StandardBleDevice extends EventTarget { readonly id: string; readonly name?: string; readonly gatt?: StandardBleGatt }
export interface StandardBleBluetooth { requestDevice(options: { filters: { services: string[] }[] }): Promise<StandardBleDevice> }
export interface StandardBleReading {
  readonly source: Readonly<SourceIdentity>;
  readonly profileId: string;
  readonly characteristic: string;
  /** Per-profile notification sequence, including malformed packets (reported separately). */
  readonly sequence: number;
  readonly measurement: StandardBleValue;
}
export type StandardBleCloseReason = 'requested' | 'aborted' | 'device' | 'error';
export interface StandardBleOptions {
  profiles: readonly StandardBleProfile[];
  targetUserId: string;
  connectionId: string;
  transport?: string;
  device?: StandardBleDevice;
  bluetooth?: StandardBleBluetooth;
  signal?: AbortSignal;
  clock?: () => number;
  operationTimeoutMs?: number;
  shutdownTimeoutMs?: number;
  /** Plus at most one async callback in flight. Overflow closes acquisition visibly. */
  maxPendingReadings?: number;
  onMeasurement(reading: StandardBleReading): void | Promise<void>;
  onError?(error: unknown): void;
  onDisconnect?(reason: StandardBleCloseReason): void;
}
export interface StandardBleConnection {
  readonly source: Readonly<SourceIdentity>;
  readonly deviceName?: string;
  readonly closed: boolean;
  /** Mandatory feature reads, once per service/feature; per requested profile for convenient lookup. */
  readonly features: Readonly<Record<string, StandardBleFeatures>>;
  /** Explicit same-service status/identity read, owned bytes. Does not probe attributes automatically. */
  readAttribute(profileId:string,characteristicUuid:string):Promise<Uint8Array>;
  /** Authenticated read-only RACP query. Concurrent record queries are rejected; responses retain native status/count. Delivery callbacks may still be queued when it resolves. */
  requestRecords(profileId:string,query:RecordAccessQuery):Promise<RecordAccessResponse>;
  close(): Promise<void>;
}
// Include pending connects: two simultaneous callers must not acquire the same device.
const owners = new Map<string, object>();
const boundedInteger = (n: number, min: number, max: number) => { if (!Number.isInteger(n) || n < min || n > max) throw new RangeError(`Expected an integer in ${min}..${max}`); return n; };
const text = (value: string) => { if (typeof value !== 'string' || !value.trim() || value.length > 256) throw new TypeError('Invalid standard BLE identifier'); return value; };

/** Call from a gesture for the chooser. One owned GATT connection; explicit required profiles only. */
export async function connectStandardBle(options: StandardBleOptions): Promise<StandardBleConnection> {
  const routing = createSource({ targetUserId: options.targetUserId, connectionId: options.connectionId, deviceId: 'pending', transport: options.transport ?? (options.bluetooth as StandardBleBluetooth & { transport?: string })?.transport ?? (options.device as StandardBleDevice & { transport?: string })?.transport ?? 'web-bluetooth' });
  if (!Array.isArray(options.profiles) || !options.profiles.length || options.profiles.length > 16 || typeof options.onMeasurement !== 'function') throw new TypeError('One to sixteen profiles and onMeasurement are required');
  const profiles = options.profiles.map(profile => {
    text(profile.id); text(profile.service); text(profile.characteristic);if(profile.feature)text(profile.feature.characteristic);if(profile.recordAccess)text(profile.recordAccess);
    if (!['notify', 'indicate'].includes(profile.delivery) || typeof profile.decode !== 'function' || profile.feature&&typeof profile.feature.decode !== 'function') throw new TypeError('Invalid standard BLE profile');
    return Object.freeze({ ...profile, ...(profile.feature?{feature:Object.freeze({ ...profile.feature })}:{}) });
  });
  if (new Set(profiles.map(p => p.id)).size !== profiles.length || new Set(profiles.map(p => `${p.service}/${p.characteristic}`)).size !== profiles.length) throw new TypeError('Duplicate BLE profile or characteristic');
  const timeout = boundedInteger(options.operationTimeoutMs ?? 10000, 1, 60000), shutdownTimeout = boundedInteger(options.shutdownTimeoutMs ?? 1000, 1, 5000), maxPending = boundedInteger(options.maxPendingReadings ?? 8, 1, 64);
  const { signal, onMeasurement, onError, onDisconnect } = options, clock = options.clock ?? Date.now;
  const aborted = () => new DOMException('Standard BLE session closed', 'AbortError');
  if (signal?.aborted) throw aborted();
  const bluetooth = options.bluetooth ?? (typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { bluetooth?: StandardBleBluetooth }).bluetooth);
  if (!options.device && (!bluetooth || !options.bluetooth && globalThis.isSecureContext !== true)) throw new Error('Standard BLE requires a secure Web Bluetooth context or explicit transport');
  let device: StandardBleDevice | undefined, source: Readonly<SourceIdentity>, owned = false, closed = false, cleanupDone = false, ready = false, nativePending = 0, consumerBusy = false;
  let closePromise: Promise<void> | undefined;
  const token = {}, queue: StandardBleReading[] = [], waits = new Set<(error: unknown) => void>();
  const subscriptions: { characteristic: StandardBleCharacteristic; listener: EventListener; started: boolean }[] = [];
  const features: Record<string, StandardBleFeatures> = Object.create(null);
  const report = (error: unknown) => { try { onError?.(error); } catch { /* Cleanup cannot depend on observers. */ } };
  const disconnectOwned = () => { try { if (owned && device?.gatt?.connected) device.gatt.disconnect(); } catch (error) { report(error); } };
  const unlock = () => { if (cleanupDone && nativePending === 0 && device && owners.get(device.id) === token) owners.delete(device.id); };
  async function stop(characteristic: StandardBleCharacteristic) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    nativePending++;
    const stopped = Promise.resolve().then(() => characteristic.stopNotifications()).then(value => { nativePending--; unlock(); return value; }, error => { nativePending--; unlock(); throw error; });
    try { await Promise.race([stopped, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('BLE notification shutdown timed out')), shutdownTimeout); })]); }
    catch (error) { report(error); }
    finally { clearTimeout(timer); }
  }
  function close(reason: StandardBleCloseReason = 'requested'): Promise<void> {
    if (closePromise) return closePromise;
    closed = true; ready = false; queue.length = 0;
    signal?.removeEventListener('abort', abort); device?.removeEventListener('gattserverdisconnected', disconnected);
    for (const sub of subscriptions) sub.characteristic.removeEventListener('characteristicvaluechanged', sub.listener);
    for (const fail of [...waits]) fail(aborted()); waits.clear();
    // Assign before callbacks/native disconnect can re-enter close.
    closePromise = Promise.resolve().then(async () => {
      await Promise.all(subscriptions.filter(sub => sub.started).map(sub => { sub.started = false; return stop(sub.characteristic); }));
      disconnectOwned(); cleanupDone = true; unlock();
    });
    try { onDisconnect?.(reason); } catch (error) { report(error); }
    return closePromise;
  }
  function fatal(error: unknown) { if (!closed) { report(error); void close('error'); } }
  function abort() { void close('aborted'); disconnectOwned(); }
  function disconnected() { void close('device'); }
  const assertOpen = () => { if (closed || signal?.aborted) throw aborted(); };
  function operation<T>(promise: Promise<T>, label: string, late?: (value: T) => void, settled?: (value: T) => void): Promise<T> {
    nativePending++;
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = (error?: unknown, value?: T) => { if (done) return; done = true; clearTimeout(timer); waits.delete(fail); if (error) reject(error); else resolve(value!); };
      const fail = (error: unknown) => finish(error);
      const timer = setTimeout(() => { const error = new Error(`Standard BLE ${label} timed out`); finish(error); fatal(error); }, timeout);
      waits.add(fail);
      promise.then(value => {
        nativePending--;
        if (closed) { try { late?.(value); } catch (error) { report(error); } disconnectOwned(); unlock(); }
        else settled?.(value);
        finish(undefined, value);
      }, error => { nativePending--; unlock(); finish(error); });
      if (closed) fail(aborted());
    });
  }
  function pump() {
    if (!ready || closed || consumerBusy) return;
    while (!closed && queue.length) {
      try {
        const result = onMeasurement(queue.shift()!);
        if (result && typeof result.then === 'function') {
          consumerBusy = true;
          void Promise.resolve(result).then(() => { consumerBusy = false; pump(); }, error => { consumerBusy = false; fatal(error); }); return;
        }
      } catch (error) { fatal(error); }
    }
  }
  signal?.addEventListener('abort', abort, { once: true });
  try {
    // No await before invoking the chooser: preserve transient activation. All requested services are required.
    const chosen = options.device ? Promise.resolve(options.device) : bluetooth!.requestDevice({ filters: [{ services: [...new Set(profiles.map(p => p.service))] }] });
    device = await new Promise<StandardBleDevice>((resolve, reject) => {
      const fail = (error: unknown) => reject(error); waits.add(fail);
      chosen.then(value => { waits.delete(fail); resolve(value); }, error => { waits.delete(fail); reject(error); });
      if (closed) fail(aborted());
    });
    assertOpen(); text(device.id);
    if (!device.gatt) throw new Error('Device has no GATT server');
    if (owners.has(device.id) || device.gatt.connected) throw new Error('Device already owned or connected');
    if (owners.size >= 64) throw new RangeError('BLE ownership budget exceeded');
    owners.set(device.id, token); owned = true;
    source = createSource({ ...routing, deviceId: device.id });
    device.addEventListener('gattserverdisconnected', disconnected);
    const server = await operation(device.gatt.connect(), 'connect'); assertOpen();
    const services = new Map<string, StandardBleService>(), featureValues = new Map<string, StandardBleFeatures>();
    for (const profile of profiles) {
      let service = services.get(profile.service);
      if (!service) { service = await operation(server.getPrimaryService(profile.service), 'service discovery'); assertOpen(); services.set(profile.service, service); }
      const key = `${profile.service}/${profile.feature?.characteristic}`;
      let feature = featureValues.get(key);
      if (!feature&&profile.feature) {
        const characteristic = await operation(service.getCharacteristic(profile.feature.characteristic), 'feature discovery'); assertOpen();
        const data = await operation(characteristic.readValue(), 'feature read'); assertOpen();
        const decoded: StandardBleFeatures = profile.feature.decode(data);
        feature = Object.freeze(decoded) as StandardBleFeatures; featureValues.set(key, feature);
      }
      if(feature)features[profile.id] = feature;
      const characteristic = await operation(service.getCharacteristic(profile.characteristic), 'measurement discovery'); assertOpen();
      let sequence = 0;
      const listener = () => {
        if (closed || !characteristic.value) return;
        const currentSequence = sequence++;
        let measurement: StandardBleValue;
        try { measurement = profile.decode(characteristic.value, receipt(clock()),feature); }
        catch (error) { report(error); return; }
        if (closed) return;
        if (queue.length >= maxPending) { fatal(new RangeError('Standard BLE consumer queue full; acquisition closed without silent loss')); return; }
        queue.push({ source, profileId: profile.id, characteristic: profile.characteristic, sequence: currentSequence, measurement }); pump();
      };
      const subscription = { characteristic, listener, started: false }; subscriptions.push(subscription);
      characteristic.addEventListener('characteristicvaluechanged', listener);
      await operation(characteristic.startNotifications(), 'subscription', () => { void stop(characteristic); }, () => { subscription.started = true; });
      assertOpen();
    }
    ready = true; pump(); assertOpen();
    let recordBusy=false,attributeBusy=false;const recordSubscriptions=new Map<string,StandardBleCharacteristic>();
    const selectedProfile=(id:string)=>{const profile=profiles.find(p=>p.id===id);if(!profile)throw new TypeError('Unselected standard profile');return profile;};
    return { source, deviceName: device.name, features: Object.freeze(features), get closed() { return closed; }, close: () => close(),
      async readAttribute(profileId:string,uuid:string){assertOpen();if(attributeBusy||recordBusy)throw new Error('Await the active attribute/record operation');text(uuid);const p=selectedProfile(profileId),service=services.get(p.service)!;attributeBusy=true;try{const characteristic=await operation(service.getCharacteristic(uuid),'attribute discovery');assertOpen();const value=await operation(characteristic.readValue(),'attribute read');assertOpen();if(value.byteLength>512)throw new RangeError('Attribute byte limit exceeded');return new Uint8Array(value.buffer,value.byteOffset,value.byteLength).slice();}finally{attributeBusy=false;}},
      async requestRecords(profileId:string,query:RecordAccessQuery){
        assertOpen();if(recordBusy||attributeBusy)throw new Error('Await the active attribute/record query');const profile=selectedProfile(profileId),bytes=encodeRecordAccessQuery(query);if(!profile.recordAccess)throw new TypeError('Profile has no record access');recordBusy=true;
        let listener:EventListener|undefined,characteristic:StandardBleCharacteristic|undefined,rejectReply:((e:unknown)=>void)|undefined;
        try{
          const key=`${profile.service}/${profile.recordAccess}`;characteristic=recordSubscriptions.get(key);
          if(!characteristic){characteristic=await operation(services.get(profile.service)!.getCharacteristic(profile.recordAccess),'record discovery');assertOpen();}
          if(typeof characteristic.writeValueWithResponse!=='function')throw new Error('Native transport cannot issue record queries');
          const c=characteristic,reply=new Promise<RecordAccessResponse>((resolve,reject)=>{rejectReply=reject;listener=()=>{try{if(!c.value)throw new Error('Missing record response');const result=decodeRecordAccessResponse(c.value);if(result.opcode===5&&bytes[0]!==4||result.opcode===6&&result.requestedOpcode!==bytes[0])throw new Error('Record response mismatch');resolve(result);}catch(error){reject(error);}};c.addEventListener('characteristicvaluechanged',listener);});
          // Register response ownership before subscribing/writing; some platforms deliver immediately.
          const boundedReply=operation(reply,'record response');void boundedReply.catch(()=>{});
          if(!recordSubscriptions.has(key)){const sub={characteristic:c,listener:()=>{},started:false};subscriptions.push(sub);await operation(c.startNotifications(),'record subscription',()=>{void stop(c);},()=>{sub.started=true;});recordSubscriptions.set(key,c);}
          assertOpen();const result=await Promise.all([operation(c.writeValueWithResponse!(bytes),'record query'),boundedReply]);assertOpen();return result[1];
        }catch(error){rejectReply?.(error);fatal(error);throw error;}
        finally{if(listener)characteristic?.removeEventListener('characteristicvaluechanged',listener);recordBusy=false;}
      },
    };
  } catch (error) { if (!closed) report(error); await close(signal?.aborted ? 'aborted' : 'error'); throw error; }
}
