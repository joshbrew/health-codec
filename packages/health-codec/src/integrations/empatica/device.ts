import {healthReading, healthReady} from '../../api/index.js';
import {healthGetters, type HealthMetric, type HealthOperationContext, type HealthPayload} from '../../api/types.js';
import type {AvroReadOptions} from '../../files/avro.js';
import type {BinaryFileSource} from '../../files/binary.js';
import {readEmpaticaE4, readEmpaticaBiomarker, type EmpaticaCsvOptions} from './files.js';
import {readEmbracePlus, type EmbracePlusBlock} from './raw.js';
import {EmpaticaError, type E4Kind, type E4Batch, type EmpaticaCsvInput, type EmpaticaBiomarkerKind, type EmpaticaBiomarkerRow} from './models.js';

export interface EmpaticaFileSession {readonly route:'file'; readonly closed:boolean;}
/** Fresh, replayable source per operation. A browser File can be opened with () => file.stream(); no prefetch/background acquisition. */
export type EmpaticaOpen<T> = (signal:AbortSignal) => T | Promise<T>;
type Route<T> = (signal:AbortSignal) => AsyncIterable<T>;
type Definition<R> = {
  readonly id:string; readonly transport:'file';
  setup(input:Record<string,never>,context:HealthOperationContext):Promise<{readonly status:'ready';readonly session:EmpaticaFileSession}>;
  disconnect(context:HealthOperationContext<EmpaticaFileSession>):Promise<void>;
  readonly api:{readonly route:'file';};
  readonly streams:{readonly [K in keyof R]:(request:undefined,context:HealthOperationContext<EmpaticaFileSession>)=>AsyncGenerator<HealthPayload<R[K],R[K]>>};
} & {readonly [K in keyof R as K extends HealthMetric ? (typeof healthGetters)[K] : never]:(request:undefined,context:HealthOperationContext<EmpaticaFileSession>)=>Promise<HealthPayload<R[K],R[K]>>};

/** Finite file operations have a separate lifecycle from a nonterminating sensor pull. No polling at EOF. */
function fileDevice<R>(id:string,routes:{[K in keyof R]:Route<R[K]>}):Definition<R> {
  const names = Object.keys(routes) as (keyof R & HealthMetric)[];
  if (!names.length || names.some(k => !Object.hasOwn(healthGetters,k))) throw new EmpaticaError('input');
  let active: {session:EmpaticaFileSession;life:AbortController;busy:boolean}|undefined;
  const streams:Record<string,unknown> = {}, getters:Record<string,unknown> = {};
  for (const metric of names) {
    const route = routes[metric];
    const stream = async function* (_request:undefined,context:HealthOperationContext<EmpaticaFileSession>) {
      const state = active; if (!state || state.session !== context.session || state.session.closed) throw new EmpaticaError('closed');
      if (state.busy) throw new EmpaticaError('busy'); if (context.signal.aborted) throw new EmpaticaError('aborted'); state.busy = true;
      const life = new AbortController(), abort = () => life.abort();
      context.signal.addEventListener('abort',abort,{once:true}); state.life.signal.addEventListener('abort',abort,{once:true});
      try {
        for await (const batch of route(life.signal)) {if (life.signal.aborted) throw new EmpaticaError('aborted'); yield healthReading(batch);}
        if (life.signal.aborted) throw new EmpaticaError('aborted');
      } finally {life.abort(); state.busy = false; context.signal.removeEventListener('abort',abort); state.life.signal.removeEventListener('abort',abort);}
    };
    streams[metric] = stream;
    getters[healthGetters[metric]] = async (request:undefined,context:HealthOperationContext<EmpaticaFileSession>) => {
      const iterator = stream(request,context); try {const first = await iterator.next(); if (first.done) throw new EmpaticaError('empty'); return first.value;} finally {await iterator.return(undefined);}
    };
  }
  return Object.freeze({id,transport:'file' as const,...getters,streams:Object.freeze(streams),api:Object.freeze({route:'file' as const}),
    async setup(_input:Record<string,never>,context:HealthOperationContext) {
      if (active && !active.session.closed) throw new EmpaticaError('busy'); if (context.signal.aborted) throw new EmpaticaError('aborted');
      const life = new AbortController(), session:EmpaticaFileSession = Object.freeze({route:'file' as const,get closed(){return life.signal.aborted;}}); active = {session,life,busy:false}; return healthReady(session);
    },
    async disconnect(context:HealthOperationContext<EmpaticaFileSession>) {if (active?.session === context.session) active.life.abort();}
  }) as Definition<R>;
}
const e4Metrics = {ACC:'accelerometer',BVP:'ppg',EDA:'eda',TEMP:'temperature',HR:'heartRate',IBI:'hrv'} as const;
type E4Files = Partial<{[K in E4Kind]:EmpaticaOpen<EmpaticaCsvInput>}>;
type E4Routes<F extends E4Files> = {[K in Extract<keyof F,E4Kind> as (typeof e4Metrics)[K]]:E4Batch<K>};
/** Available getters follow exactly the supplied files. getPpg()/other getters replay the FIRST bounded batch; streams replay the complete file.
 * IBI routes use the shared hrv vocabulary but return native irregular beat intervals, not computed RMSSD or repaired beats. */
export function empaticaE4Device<const F extends E4Files>(files:F,options:Omit<EmpaticaCsvOptions,'signal'> = {}):Definition<E4Routes<F>> {
  const pinned = {...options}, routes:Record<string,Route<unknown>> = {};
  for (const [key,open] of Object.entries(files)) {
    if (!Object.hasOwn(e4Metrics,key) || typeof open !== 'function') throw new EmpaticaError('input'); const kind = key as E4Kind;
    routes[e4Metrics[kind]] = async function* (signal) {yield* readEmpaticaE4(await open(signal),kind,{...pinned,signal});};
  }
  return fileDevice('empatica:e4-export',routes) as Definition<E4Routes<F>>;
}
/** Explicit metric mapping for derived biomarker CSVs; e.g. {sleep:{kind:'sleep-detection',open}}. No waveform/biomarker equivalence inferred. */
export function empaticaBiomarkerDevice<const M extends Partial<Record<HealthMetric,{readonly kind:EmpaticaBiomarkerKind;readonly open:EmpaticaOpen<EmpaticaCsvInput>}>>>(mapping:M,options:Omit<EmpaticaCsvOptions,'signal'> = {}):Definition<{[K in keyof M]:EmpaticaBiomarkerRow<Extract<M[K],{kind:EmpaticaBiomarkerKind}>['kind']>}> {
  const pinned = {...options}, routes:Record<string,Route<unknown>> = {};
  for (const [metric,spec] of Object.entries(mapping)) {
    if (!spec || typeof spec.open !== 'function') throw new EmpaticaError('input'); const {open,kind} = spec;
    routes[metric] = async function* (signal) {yield* readEmpaticaBiomarker(await open(signal),kind,{...pinned,signal});};
  }
  return fileDevice('empatica:biomarkers',routes) as Definition<{[K in keyof M]:EmpaticaBiomarkerRow<Extract<M[K],{kind:EmpaticaBiomarkerKind}>['kind']>}>;
}
/** Explicitly advertised metrics all retain the complete Avro block; each sensor's independent clock/rate stays on records[].rawData.
 * A study may omit a requested sensor: inspect its optional native field. No fake samples or inferred capabilities. */
export type EmbracePlusMetric='ppg'|'accelerometer'|'gyroscope'|'eda'|'temperature'|'steps'|'hrv'|'events';
export function empaticaRawDevice<const M extends readonly EmbracePlusMetric[]>(metrics:M,open:EmpaticaOpen<Uint8Array|Blob|BinaryFileSource>,options:Omit<AvroReadOptions,'signal'> = {}):Definition<{[K in M[number]]:EmbracePlusBlock}> {
  const allowed = ['ppg','accelerometer','gyroscope','eda','temperature','steps','hrv','events'], pinned = {...options}, routes:Record<string,Route<EmbracePlusBlock>> = {};
  if (!Array.isArray(metrics) || new Set(metrics).size !== metrics.length || typeof open !== 'function' || metrics.some(m => !allowed.includes(m))) throw new EmpaticaError('input');
  for (const metric of metrics) routes[metric] = async function* (signal) {yield* readEmbracePlus(await open(signal),{...pinned,signal});};
  return fileDevice('empatica:embraceplus-raw',routes) as Definition<{[K in M[number]]:EmbracePlusBlock}>;
}
