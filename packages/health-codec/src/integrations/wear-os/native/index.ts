import { createSource, type SourceIdentity } from '../../../core/index.js';
import type { SignalBlock } from '../../../processing/index.js';
import {runningSession}from './running.js';
export type{WearCadenceInput,WearExerciseReceipt,WearRunningSession}from './running.js';

/** Foreground watch/phone RPC. The optional native package supplies this boundary. */
export interface WearBridge {
  nodes(options?: {signal?: AbortSignal}): Promise<{ nodes: { id: string; name: string; nearby: boolean }[] }>;
  exchange(input: { nodeId: string; request: Record<string, unknown>; signal?: AbortSignal }): Promise<unknown>;
}
/** Native Samsung Builder fields. Supplied only for BIA/MF-BIA or running sweat loss;never guessed from a user ID. */
export interface WearSamsungUserProfile {
  /** Samsung Builder range20..300 centimeters. */ readonly heightCm:number;
  /** Samsung Builder range2..500 kilograms. */ readonly weightKg:number;
  /** Integer0..200. Native SDK model eligibility is separate. */ readonly age:number;
  /** Native Samsung enum:0=female,1=male;not an inferred identity field. */ readonly gender:0|1;
}
/** Known companion profiles;runtime discovery remains authoritative for the selected watch. */
export type WearStreamId = 'android.accelerometer'|'android.linear-acceleration'|'android.gyroscope'|'android.magnetometer'|'android.pressure'|'android.heart-rate'|
  'samsung.accelerometer'|'samsung.heart-rate'|'samsung.ppg'|'samsung.ppg-on-demand'|'samsung.ecg'|'samsung.eda'|'samsung.skin-temperature'|
  'samsung.skin-temperature-on-demand'|'samsung.spo2'|'samsung.bia'|'samsung.mf-bia'|'samsung.sweat-loss';
export interface WearStartOptions {
  readonly nodeId:string;readonly source:SourceIdentity;readonly streams:readonly (WearStreamId|(string & {}))[];
  readonly androidPeriodUs?:number;
  readonly samsungUserProfile?:WearSamsungUserProfile;
  /** Cancels startup and closes the returned session when aborted. */ readonly signal?:AbortSignal;
}
export interface WearClientOptions {
  /** Per-call host deadline1..60000ms;default8000 covers native lookup+RPC bounds. */ readonly timeoutMs?:number;
  /** Independent stop deadline1..60000ms;default4000. */ readonly cleanupTimeoutMs?:number;
}
export type WearClock = 'android-elapsed-realtime-ns' | 'samsung-sdk-ms';
export interface WearCapability {
  id: string; provider: 'android' | 'samsung'; mode: 'continuous' | 'on-demand'|'exercise';
  permission: 'granted' | 'required'; nominalRateHz: number | null;
  channels: { key: string; unit: string }[];
}
export interface WearBatch {
  source: Readonly<SourceIdentity>; sessionId: string; stream: string; sequence: number;
  sampleSequence: number; droppedSamples: number; clockId: string; clock: WearClock;
  /** Exact SDK integers. Android nanoseconds are never rounded through JSON numbers. */
  timestamps: readonly bigint[];
  channels: { key: string; unit: string; values: Float64Array }[];
  /** Missing/sparse fields stay NaN in values and 0 in this mask. No fabricated samples. */
  valid: readonly Uint8Array[];
  extras: readonly Record<string, unknown>[];
}
export interface WearStopReport { discardedQueuedSamples: number; unacknowledgedSamples: number }
/** Exact profile from the common decoder;STATUS is present only if the SDK supplied it. */
export interface WearSweatBatch extends WearBatch {
  stream:'samsung.sweat-loss';channels:[{key:'sweatLoss';unit:'mL';values:Float64Array}];
  extras:readonly (Record<string,unknown>&{STATUS?:number})[];
}
function object(value: unknown): Record<string, any> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid Wear response');
  return value as Record<string, any>;
}
function text(value: unknown): string {
  if (typeof value !== 'string' || !value.length || value.length > 256) throw new Error('Invalid Wear identifier');
  return value;
}
function integer(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 0) throw new Error('Invalid Wear counter');
  return value as number;
}
function checkSignal(signal:AbortSignal|undefined):void {
  if(signal!==undefined&&(!signal||typeof signal.aborted!=='boolean'||typeof signal.addEventListener!=='function'||typeof signal.removeEventListener!=='function'))throw new TypeError('Invalid Wear AbortSignal');
}
export function decodeWearBatch(value: unknown, source: SourceIdentity, sessionId: string): WearBatch {
  const v = object(value);
  if (v.sessionId !== sessionId || !['android-elapsed-realtime-ns', 'samsung-sdk-ms'].includes(v.clock)) throw new Error('Wear session/clock mismatch');
  if (!Array.isArray(v.timestamps) || v.timestamps.length < 1 || v.timestamps.length > 64 || !Array.isArray(v.channels) || v.channels.length < 1 || v.channels.length > 8) throw new Error('Wear batch budget exceeded');
  const timestamps = v.timestamps.map((t: unknown) => {
    if (typeof t !== 'string' || !/^(0|[1-9][0-9]{0,18})$/.test(t) || BigInt(t) > 9223372036854775807n) throw new Error('Invalid exact Wear timestamp');
    return BigInt(t);
  });
  const seen = new Set<string>(), valid: Uint8Array[] = [];
  const channels = v.channels.map((raw: unknown) => {
    const c = object(raw), key = text(c.key), unit = text(c.unit);
    if (seen.has(key) || !Array.isArray(c.values) || c.values.length !== timestamps.length) throw new Error('Invalid Wear channel shape');
    seen.add(key); const mask = new Uint8Array(timestamps.length);
    const values = Float64Array.from(c.values, (x: unknown, i: number) => {
      if (x === null) return NaN;
      if (typeof x !== 'number' || !Number.isFinite(x)) throw new Error('Invalid Wear sample');
      mask[i] = 1; return x;
    });
    valid.push(mask); return { key, unit, values };
  });
  if (!Array.isArray(v.extras) || v.extras.length !== timestamps.length) throw new Error('Invalid Wear metadata');
  // Snapshot JSON metadata so consumers cannot mutate the caller's native response objects.
  const encoded = JSON.stringify(v.extras);
  if (encoded.length > 56000) throw new Error('Wear metadata budget exceeded');
  const extras = JSON.parse(encoded).map(object);
  if(v.stream==='samsung.sweat-loss'&&(channels.length!==1||channels[0].key!=='sweatLoss'||channels[0].unit!=='mL'||extras.some((e:Record<string,unknown>)=>e.STATUS!==undefined&&!Number.isSafeInteger(e.STATUS))))throw new Error('Invalid native sweat-loss layout/status');
  return { source: createSource(source), sessionId, stream: text(v.stream), sequence: integer(v.sequence), sampleSequence: integer(v.sampleSequence), droppedSamples: integer(v.droppedSamples), clockId: `${v.clock}:${sessionId}`, clock: v.clock, timestamps, channels, valid, extras };
}

/** Opt in to a uniform-rate DSP block only after checking every original timestamp. */
export function wearBatchToSignalBlock(batch: WearBatch, options: { sequence: number; sampleRateHz: number; toleranceMs: number; channels: readonly string[]; origin: bigint }): SignalBlock & { wear: { timestamps: readonly bigint[]; origin: bigint; sampleSequence: number; droppedSamples: number; extras: readonly Record<string, unknown>[] } } {
  const { sampleRateHz, toleranceMs, origin } = options;
  integer(options.sequence);
  if (!(sampleRateHz > 0 && sampleRateHz <= 100000) || !Number.isFinite(sampleRateHz) || !Number.isFinite(toleranceMs) || toleranceMs < 0 || toleranceMs > 500 / sampleRateHz || typeof origin !== 'bigint' || !options.channels.length || new Set(options.channels).size !== options.channels.length) throw new Error('Invalid explicit Wear timing policy');
  const scale = batch.clock === 'android-elapsed-realtime-ns' ? 1e6 : 1;
  const relativeMs = (t: bigint) => {
    const delta = t - origin;
    if (delta > BigInt(Number.MAX_SAFE_INTEGER) || delta < -BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('Wear timing origin too distant');
    return Number(delta) / scale;
  };
  const startTimeMs = relativeMs(batch.timestamps[0]);
  for (let i = 0; i < batch.timestamps.length; i++) {
    if ((i && batch.timestamps[i] <= batch.timestamps[i - 1]) || Math.abs(relativeMs(batch.timestamps[i]) - startTimeMs - i * 1000 / sampleRateHz) > toleranceMs) throw new Error('Irregular Wear timestamps require explicit resampling');
  }
  const channels = options.channels.map(key => {
    const i = batch.channels.findIndex(c => c.key === key);
    if (i < 0 || batch.valid[i].some(v => v !== 1)) throw new Error('Missing Wear channel samples cannot enter DSP');
    return { ...batch.channels[i], values: batch.channels[i].values.slice() };
  });
  return { source: batch.source, streamId: `wear:${batch.stream}`, sequence: options.sequence, sampleRateHz, startTimeMs, clockId: `${batch.clockId}:origin:${origin}`, channels, wear: { timestamps: [...batch.timestamps], origin, sampleSequence: batch.sampleSequence, droppedSamples: batch.droppedSamples, extras: batch.extras } };
}

export function createWearClient(bridge: WearBridge, options:WearClientOptions={}) {
  const timeoutMs=options.timeoutMs??8000,cleanupTimeoutMs=options.cleanupTimeoutMs??4000;
  for(const n of [timeoutMs,cleanupTimeoutMs])if(!Number.isSafeInteger(n)||n<1||n>60000)throw new RangeError('Wear deadline must be 1..60000 ms');
  const pending={normal:false,cleanup:false};
  let activeSession:string|undefined;
  const aborted=(signal:AbortSignal)=>signal.reason instanceof Error?signal.reason:new DOMException('Wear operation aborted','AbortError');
  // Keep the slot until the real host promise settles,even if a bridge ignores cancellation.
  // One independent stop slot permits cleanup without accumulating abandoned requests.
  function call<T>(dispatch:(signal:AbortSignal)=>Promise<T>,signal?:AbortSignal,cleanup=false):Promise<T> {
    checkSignal(signal);
    if(signal?.aborted)return Promise.reject(aborted(signal));
    const slot=cleanup?'cleanup':'normal';
    if(pending[slot]||(!cleanup&&pending.cleanup))return Promise.reject(new Error('Wear bridge request still pending'));
    pending[slot]=true;
    return new Promise<T>((resolve,reject)=>{
      const controller=new AbortController();let settled=false;
      const finish=(error:unknown,value?:T)=>{if(settled)return;settled=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);if(error!==undefined)reject(error);else resolve(value!);};
      const abort=()=>{const error=aborted(signal!);controller.abort(error);finish(error);};
      const timer=setTimeout(()=>{const error=new Error('Wear bridge deadline exceeded');error.name='TimeoutError';controller.abort(error);finish(error);},cleanup?cleanupTimeoutMs:timeoutMs);
      signal?.addEventListener('abort',abort,{once:true});
      Promise.resolve().then(()=>{if(controller.signal.aborted)throw controller.signal.reason;return dispatch(controller.signal);}).then(value=>{pending[slot]=false;finish(undefined,value);},error=>{pending[slot]=false;finish(error);});
      if(signal?.aborted)abort();
    });
  }
  async function rpc(nodeId: string, request: Record<string, unknown>,signal?:AbortSignal,cleanup=false,onDispatch?:()=>void) {
    const v = object(await call(s=>{onDispatch?.();return bridge.exchange({ nodeId: text(nodeId), request: { version: 1, ...request },signal:s });},signal,cleanup));
    if(v.version!==1)throw new Error('Invalid Wear RPC version');
    if(v.ok!==true)throw Object.assign(new Error(typeof v.error==='string'?v.error:'Wear RPC rejected'),{code:v.ok===false?'wear-rpc-rejected':'wear-rpc-invalid'});
    return v;
  }
  return {
    async devices({signal}:{signal?:AbortSignal}={}) {
      const result = await call(s=>bridge.nodes({signal:s}),signal);
      if (!Array.isArray(result.nodes) || result.nodes.length > 64) throw new Error('Invalid Wear node inventory');
      return result.nodes.filter(n => n.nearby === true).map(n => ({ id: text(n.id), name: text(n.name) }));
    },
    async capabilities(nodeId: string,{signal}:{signal?:AbortSignal}={}): Promise<{ armed: boolean; samsung: string; streams: WearCapability[] }> {
      const v = await rpc(nodeId, { op: 'capabilities' },signal);
      if (typeof v.armed !== 'boolean' || typeof v.samsung !== 'string' || !Array.isArray(v.streams) || v.streams.length > 32) throw new Error('Invalid Wear capabilities');
      const ids = new Set<string>();
      const streams = v.streams.map((raw: unknown): WearCapability => {
        const c = object(raw), id = text(c.id);
        if (ids.has(id) || !['android','samsung'].includes(c.provider) || !['continuous','on-demand','exercise'].includes(c.mode) || !['granted','required'].includes(c.permission) || !(c.nominalRateHz === null || (Number.isFinite(c.nominalRateHz) && c.nominalRateHz > 0)) || !Array.isArray(c.channels) || c.channels.length < 1 || c.channels.length > 8) throw new Error('Invalid Wear capability');
        ids.add(id); const keys = new Set<string>();
        const channels = c.channels.map((x: unknown) => { const ch = object(x), key = text(ch.key); if (keys.has(key)) throw new Error('Duplicate Wear channel'); keys.add(key); return { key, unit: text(ch.unit) }; });
        return { id, provider: c.provider, mode: c.mode, permission: c.permission, nominalRateHz: c.nominalRateHz, channels };
      });
      return { armed: v.armed, samsung: v.samsung, streams };
    },
    async start(options:WearStartOptions) {
      checkSignal(options.signal);
      const source = createSource(options.source), nodeId = text(options.nodeId), streams = options.streams.map(text);
      if (source.deviceId !== nodeId || streams.length < 1 || streams.length > 8 || new Set(streams).size !== streams.length) throw new Error('Invalid explicit Wear device/streams');
      const androidPeriodUs = options.androidPeriodUs ?? 20000;
      if (!Number.isSafeInteger(androidPeriodUs) || androidPeriodUs < 5000 || androidPeriodUs > 1000000) throw new Error('Wear Android period must be 5000..1000000 us');
      const exercise=streams.includes('samsung.sweat-loss');
      if(exercise&&streams.length!==1)throw new TypeError('Sweat loss requires an exclusive exercise session');
      const composition=streams.some(s=>s==='samsung.bia'||s==='samsung.mf-bia')||exercise;
      let samsungUserProfile:WearSamsungUserProfile|undefined;
      if(composition !== (options.samsungUserProfile!==undefined))throw new TypeError('Samsung user profile is required only for BIA/MF-BIA or sweat-loss exercise');
      if(composition){
        const p=options.samsungUserProfile!,fields=['heightCm','weightKg','age','gender'] as const;
        if(!p||typeof p!=='object'||Object.getOwnPropertyNames(p).length!==4||Object.getOwnPropertySymbols(p).length||fields.some(k=>!Object.getOwnPropertyDescriptor(p,k)||!('value'in Object.getOwnPropertyDescriptor(p,k)!)))throw new TypeError('Invalid Samsung user profile fields');
        const {heightCm,weightKg,age,gender}=p;
        if(!Number.isFinite(heightCm)||heightCm<20||heightCm>300||!Number.isFinite(weightKg)||weightKg<2||weightKg>500||!Number.isSafeInteger(age)||age<0||age>200||![0,1].includes(gender))throw new RangeError('Invalid Samsung user profile range');
        samsungUserProfile={heightCm,weightKg,age,gender};
      }
      if(options.signal?.aborted)throw aborted(options.signal);
      if(activeSession)throw new Error('Wear session already active or cleanup unconfirmed');
      const sessionId = globalThis.crypto.randomUUID();
      activeSession=sessionId;
      let closed = false, reading = false, readIndex = 0;
      const lifetime=new AbortController();
      let startIssued=false;
      const running=exercise?runningSession(async(request,signal)=>{
        const controller=new AbortController(),inputs=[lifetime.signal,...(signal?[signal]:[])];
        checkSignal(signal);const abort=()=>controller.abort(inputs.find(s=>s.aborted)?.reason);
        for(const s of inputs)s.addEventListener('abort',abort,{once:true});if(inputs.some(s=>s.aborted))abort();
        try{const v=await rpc(nodeId,{...request,sessionId},controller.signal);if(v.sessionId!==sessionId||closed)throw new Error('Exercise session mismatch/closed');return v;}
        finally{for(const s of inputs)s.removeEventListener('abort',abort);}
      },()=>closed):undefined;
      let stopping: Promise<WearStopReport> | undefined;
      const abortSession=()=>{void stop().catch(()=>{});};
      const stop = () => {
        if (!stopping) {
          closed = true;
          lifetime.abort(new DOMException('Wear session closed','AbortError'));
          options.signal?.removeEventListener('abort',abortSession);
          stopping = rpc(nodeId, { op: 'stop', sessionId },undefined,true).then(v => {
            const result={ discardedQueuedSamples: integer(v.discardedQueuedSamples), unacknowledgedSamples: integer(v.unacknowledgedSamples) };
            if(activeSession===sessionId)activeSession=undefined;return result;
          });
        }
        return stopping;
      };
      try {
        const v = await rpc(nodeId, { op: 'start', sessionId, streams, androidPeriodUs,...(samsungUserProfile?{samsungUserProfile}:{}) },options.signal,false,()=>{startIssued=true;});
        if (v.sessionId !== sessionId) throw new Error('Wear start session mismatch');
        options.signal?.addEventListener('abort',abortSession,{once:true});
        if(options.signal?.aborted)throw aborted(options.signal);
      } catch (error) {
        if(!startIssued){if(activeSession===sessionId)activeSession=undefined;throw error;}
        const failure=new Error(error instanceof Error?error.message:'Wear startup failed',{cause:error});
        failure.name=error instanceof Error?error.name:'Error';
        try { Object.defineProperty(failure,'closeResult',{value:await stop()}); }
        catch(cleanupError){Object.defineProperty(failure,'cleanupError',{value:cleanupError});}
        throw failure;
      }
      return {
        sessionId, get closed() { return closed; }, stop,exercise:running?.api,
        async read({signal}:{signal?:AbortSignal}={}): Promise<WearBatch | null> {
          checkSignal(signal);
          if (closed || reading) throw new Error(closed ? 'Wear session closed' : 'Wear read already pending');
          reading = true;
          const controller=new AbortController();
          const inputs=[lifetime.signal,...(signal?[signal]:[])];
          const abortRead=()=>controller.abort(inputs.find(s=>s.aborted)?.reason);
          for(const s of inputs)s.addEventListener('abort',abortRead,{once:true});
          if(inputs.some(s=>s.aborted))abortRead();
          try {
            const v = await rpc(nodeId, { op: 'read', sessionId, readIndex },controller.signal);
            if (v.sessionId !== sessionId || v.readIndex !== readIndex) throw new Error('Wear read response mismatch');
            const batch = v.batch === null ? null : decodeWearBatch(v.batch, source, sessionId);
            if (batch && !streams.includes(batch.stream)) throw new Error('Unrequested Wear stream');
            if (closed) throw new Error('Wear session closed');
            if(batch?.stream==='samsung.sweat-loss')running?.resultReceived();
            readIndex++; return batch;
          } finally { for(const s of inputs)s.removeEventListener('abort',abortRead);reading = false; }
        }
      };
    }
  };
}
