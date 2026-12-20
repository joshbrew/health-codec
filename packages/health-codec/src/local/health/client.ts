import { createSource } from '../../core/index.js';
import { integer, finite } from '../../processing/filters.js';
import { checkMetric, healthMetrics,nutritionUnits } from './catalog.js';
import {canonicalHealthOriginIds,sameHealthOriginIds} from './origins.js';
import type {HealthClientAvailability} from './types.js';
import type { ChangesCursor, ChangesOptions, HealthAvailability, HealthChange, HealthClientOptions, HealthMetric, HealthPage, HealthPermissions, HealthProvider, HealthRecord, HistoryCursor, HistoryOptions, NativeHealthPage, NativeHealthRecord, NativePageRequest, NativeRequest, RecordOrigin, SleepSegment } from './types.js';
export class NativeHealthBusyError extends Error { constructor() { super('Native health request capacity reached; await outstanding work'); this.name = 'NativeHealthBusyError'; } }
export class HealthCursorResetRequired extends Error { constructor(readonly provider: HealthProvider, readonly metric: HealthMetric) { super(`${provider} cursor requires an explicit history reconciliation`); this.name = 'HealthCursorResetRequired'; } }
const text = (value: unknown, name: string, max = 1024): string => { if (typeof value !== 'string' || !value.trim() || value.length > max) throw new TypeError(`Invalid ${name}`); return value; };
const time = (value: number): number => { finite(value, 'timestamp'); if (Math.abs(value) > 8.64e15) throw new RangeError('Timestamp outside JavaScript Date range'); return value; };
let requestSequence = 0;
function createClient(provider: HealthProvider, options: HealthClientOptions) {
  const originAppIds=canonicalHealthOriginIds(options.originAppIds),originSet=new Set(originAppIds);
  const source = createSource({ targetUserId: options.targetUserId, connectionId: options.connectionId, deviceId: options.deviceId, transport: provider });
  const bridge = options.bridge, maxConcurrent = integer(options.maxConcurrent ?? 2, 1, 8, 'maxConcurrent');
  const timeoutMs = integer(options.timeoutMs ?? 30000, 1, 300000, 'timeoutMs'), permissionTimeoutMs = integer(options.permissionTimeoutMs ?? 120000, 1, 300000, 'permissionTimeoutMs');
  const maxRecords = integer(options.maxRecordsPerResponse ?? 1000, 1, 10000, 'maxRecordsPerResponse'), maxPoints = integer(options.maxPointsPerResponse ?? 50000, 1, 1_000_000, 'maxPointsPerResponse');
  const active = new Map<string, () => void>(); let closed = false,originCapabilityConfirmed=false;
  const assertProvider = (result: { provider: HealthProvider }) => { if (result?.provider !== provider) throw new Error('Native health provider mismatch'); };
  const abortError = () => new DOMException('Native health request cancelled', 'AbortError');
  async function call<T>(method: keyof Omit<typeof bridge, 'cancel'>, payload: object, signal?: AbortSignal, deadline = timeoutMs): Promise<T> {
    if (closed) throw new Error('Health store is closed'); if (signal?.aborted) throw abortError();
    if (active.size >= maxConcurrent) throw new NativeHealthBusyError();
    const requestId = globalThis.crypto?.randomUUID?.() ?? `health-${Date.now()}-${++requestSequence}-${Math.random().toString(36).slice(2)}`;
    const request: NativeRequest = { provider, requestId };
    return new Promise<T>((resolve, reject) => {
      let settled = false;
      const cleanup = () => { clearTimeout(timer); signal?.removeEventListener('abort', aborted); };
      const cancel = (error: Error) => {
        if (settled) return; settled = true; cleanup(); reject(error);
        // Keep the capacity slot until the native host acknowledges cancellation or the original call settles.
        void Promise.resolve().then(() => bridge.cancel(request)).then(() => active.delete(requestId), () => {});
      };
      const aborted = () => cancel(abortError());
      const timer = setTimeout(() => cancel(new Error('Native health request timed out')), deadline);
      active.set(requestId, aborted); signal?.addEventListener('abort', aborted, { once: true });
      if (signal?.aborted) { aborted(); return; }
      const finish = (error: unknown, value?: unknown) => {
        active.delete(requestId); if (settled) return; settled = true; cleanup();
        if (error) reject(error); else resolve(value as T);
      };
      try { Promise.resolve((bridge[method] as (request: any) => Promise<unknown>)({ ...payload, ...request })).then(value => finish(undefined, value), error => finish(error)); }
      catch (error) { finish(error); }
    });
  }
  const metrics = (requested: readonly HealthMetric[]) => {
    integer(requested.length, 1, 128, 'metric count'); const result = [...new Set(requested)]; result.forEach(m => checkMetric(m, provider)); return result;
  };
  const hasOriginCapability=(f:HealthAvailability['originFiltering'])=>!!f&&f.version===1&&f.appIds===true&&f.history===true&&f.changes===true;
  async function ensureOriginFiltering(signal?:AbortSignal){if(!originAppIds.length||originCapabilityConfirmed)return;const result=await call<HealthAvailability>('availability',{},signal);assertProvider(result);if(result.availability!=='available'||!hasOriginCapability(result.originFiltering))throw new Error('Native bridge cannot confirm source-app filtering; update the bridge before reading');originCapabilityConfirmed=true;}
  function validatePermissions(result: HealthPermissions, requested: HealthMetric[]): HealthPermissions {
    assertProvider(result); const access: HealthPermissions['readAccess'] = {};
    for (const metric of requested) {
      const status = result.readAccess?.[metric];
      if (provider === 'healthkit' ? status !== 'unknown' : status !== 'granted' && status !== 'not-granted') throw new Error('Native bridge returned invalid read authorization semantics');
      access[metric] = status;
    }
    return { provider, readAccess: access, ...(result.promptCompleted === undefined ? {} : { promptCompleted: result.promptCompleted === true }) };
  }
  function scopedCursor<C extends HistoryCursor | ChangesCursor>(cursor: C, metric: HealthMetric, kind: C['kind'], from?: number, to?: number): string {
    if (cursor.version !== 2 || !sameHealthOriginIds(cursor.originAppIds,originAppIds) || cursor.provider !== provider || cursor.targetUserId !== source.targetUserId || cursor.deviceId !== source.deviceId || cursor.metric !== metric || cursor.kind !== kind || cursor.fromTimeMs !== from || (kind === 'history' && (cursor as HistoryCursor).toTimeMs !== to)) throw new Error('Cursor scope does not match participant, device, provider, metric, origin selection or query; explicitly reconcile old cursors');
    return text(cursor.token, 'cursor token', 131072);
  }
  function normalizeRecord(record: NativeHealthRecord, metric: HealthMetric, budget: { points: number }): HealthRecord {
    if (!record || record.metric !== metric) throw new Error('Native record metric mismatch');
    const startTimeMs = time(record.startTimeMs), endTimeMs = time(record.endTimeMs);
    if (endTimeMs < startTimeMs) throw new RangeError('Record end precedes start');
    const origin: RecordOrigin = { appId: text(record.origin?.appId, 'source app') };
    if(originAppIds.length&&!originSet.has(origin.appId))throw new Error('Native health origin predicate was not enforced');
    for (const key of ['sourceVersion', 'manufacturer', 'model'] as const) if (record.origin[key] !== undefined) origin[key] = text(record.origin[key], key);
    if (record.origin.recordingMethod !== undefined) origin.recordingMethod = integer(record.origin.recordingMethod, 0, Number.MAX_SAFE_INTEGER, 'recordingMethod');
    if (record.origin.deviceType !== undefined) origin.deviceType = integer(record.origin.deviceType, 0, 2147483647, 'deviceType');
    const offsets = { ...(record.startZoneOffsetSeconds === undefined ? {} : { startZoneOffsetSeconds: integer(record.startZoneOffsetSeconds, -64800, 64800, 'startZoneOffsetSeconds') }), ...(record.endZoneOffsetSeconds === undefined ? {} : { endZoneOffsetSeconds: integer(record.endZoneOffsetSeconds, -64800, 64800, 'endZoneOffsetSeconds') }), ...(record.timeZone === undefined ? {} : { timeZone: text(record.timeZone, 'timeZone') }) };
    const base = { id: text(record.id, 'record id'), metric, startTimeMs, endTimeMs, origin: Object.freeze(origin), nativeType: text(record.nativeType, 'nativeType'), ...(record.modifiedTimeMs === undefined ? {} : { modifiedTimeMs: time(record.modifiedTimeMs) }), ...offsets, provider, source };
    const countPoints=(count:number)=>{budget.points+=integer(count,0,maxPoints,'native points');if(budget.points>maxPoints)throw new RangeError('Native health point budget exceeded');};
    const nativeEnum=(n:number)=>integer(n,-2147483648,2147483647,'native enum');
    const optionalText=(value:unknown)=>{if(typeof value!=='string'||value.length>8192)throw new TypeError('Invalid native note');return value;};
    if(record.kind==='blood-pressure'){
      if(metric!=='bloodPressure'||record.unit!=='mmHg')throw new Error('Native pressure metric/unit mismatch');countPoints(2);
      if(record.componentIds!==undefined&&(!Array.isArray(record.componentIds)||record.componentIds.length>8))throw new RangeError('Pressure component budget');
      const componentIds=record.componentIds?.map(id=>text(id,'component id'));
      return {...base,metric:'bloodPressure',kind:'blood-pressure',unit:'mmHg',systolic:finite(record.systolic,'systolic'),diastolic:finite(record.diastolic,'diastolic'),...(record.bodyPosition===undefined?{}:{bodyPosition:nativeEnum(record.bodyPosition)}),...(record.measurementLocation===undefined?{}:{measurementLocation:nativeEnum(record.measurementLocation)}),...(componentIds?{componentIds}:{})};
    }
    if(record.kind==='nutrition'){
      if(metric!=='nutrition'||!Array.isArray(record.nutrients))throw new Error('Native nutrition metric mismatch');countPoints(record.nutrients.length);
      const nutrients=record.nutrients.map(n=>{if(!n||!Object.hasOwn(nutritionUnits,n.name)||n.unit!==nutritionUnits[n.name])throw new Error('Native nutrient/unit mismatch');return {name:n.name,value:finite(n.value,'nutrient'),unit:n.unit,...(n.id===undefined?{}:{id:text(n.id,'nutrient id')}),...(n.nativeType===undefined?{}:{nativeType:text(n.nativeType,'nutrient type')})};});
      if(record.unsupportedNativeTypes!==undefined&&(!Array.isArray(record.unsupportedNativeTypes)||record.unsupportedNativeTypes.length>128))throw new RangeError('Native nutrient type budget');
      const unsupportedNativeTypes=record.unsupportedNativeTypes?.map(t=>text(t,'unsupported nutrient type'));
      return {...base,metric:'nutrition',kind:'nutrition',nutrients,...(record.name===undefined?{}:{name:optionalText(record.name)}),...(record.mealType===undefined?{}:{mealType:nativeEnum(record.mealType)}),...(unsupportedNativeTypes?{unsupportedNativeTypes}:{})};
    }
    if(record.kind==='exercise'){
      if(metric!=='exercise'||!Array.isArray(record.laps)||!Array.isArray(record.segments)||!['available','consent-required','absent','not-requested'].includes(record.routeState))throw new Error('Invalid native exercise record');
      if(record.route!==undefined&&!Array.isArray(record.route)||record.events!==undefined&&!Array.isArray(record.events))throw new Error('Invalid native exercise arrays');
      countPoints(record.laps.length+record.segments.length+(record.route?.length??0)+(record.events?.length??0));
      const interval=(v:{startTimeMs:number;endTimeMs:number})=>{const start=time(v.startTimeMs),end=time(v.endTimeMs);if(start<startTimeMs||end>endTimeMs||end<start)throw new RangeError('Invalid exercise interval');return {startTimeMs:start,endTimeMs:end};};
      const laps=record.laps.map(l=>({...interval(l),...(l.lengthMeters===undefined?{}:{lengthMeters:finite(l.lengthMeters,'lap length')})}));
      const segments=record.segments.map(s=>({...interval(s),segmentType:nativeEnum(s.segmentType),repetitions:integer(s.repetitions,0,Number.MAX_SAFE_INTEGER,'repetitions')}));
      const route=record.route?.map(p=>{time(p.timeMs);finite(p.latitude,'latitude');finite(p.longitude,'longitude');if(p.timeMs<startTimeMs||p.timeMs>endTimeMs||Math.abs(p.latitude)>90||Math.abs(p.longitude)>180)throw new RangeError('Invalid native route point');return {timeMs:p.timeMs,latitude:p.latitude,longitude:p.longitude,...(p.altitudeMeters===undefined?{}:{altitudeMeters:finite(p.altitudeMeters,'altitude')}),...(p.horizontalAccuracyMeters===undefined?{}:{horizontalAccuracyMeters:finite(p.horizontalAccuracyMeters,'accuracy')}),...(p.verticalAccuracyMeters===undefined?{}:{verticalAccuracyMeters:finite(p.verticalAccuracyMeters,'accuracy')})};});
      if(route&&record.routeState!=='available')throw new Error('Native route state mismatch');
      return {...base,metric:'exercise',kind:'exercise',activityType:nativeEnum(record.activityType),laps,segments,routeState:record.routeState,...(route?{route}:{}),...(record.title===undefined?{}:{title:optionalText(record.title)}),...(record.notes===undefined?{}:{notes:optionalText(record.notes)}),...(record.durationSeconds===undefined?{}:{durationSeconds:finite(record.durationSeconds,'duration')}),...(record.totalDistanceMeters===undefined?{}:{totalDistanceMeters:finite(record.totalDistanceMeters,'distance')}),...(record.totalEnergyKcal===undefined?{}:{totalEnergyKcal:finite(record.totalEnergyKcal,'energy')}),...(record.events?{events:record.events.map(e=>({...interval(e),type:nativeEnum(e.type)}))}:{})};
    }
    if (record.kind === 'skin-temperature') {
      if(metric!=='skinTemperature'||record.unit!=='degC'||!Array.isArray(record.deltas))throw new Error('Invalid skin temperature record');
      countPoints(record.deltas.length);
      const timestampsMs=new Float64Array(record.deltas.length),deltasCelsius=new Float64Array(record.deltas.length);
      for(let i=0;i<record.deltas.length;i++){
        const sample=record.deltas[i],at=time(sample.timeMs);
        if(at<startTimeMs||at>endTimeMs||i>0&&at<timestampsMs[i-1])throw new RangeError('Invalid skin temperature sample timestamps');
        timestampsMs[i]=at;deltasCelsius[i]=finite(sample.deltaCelsius,'skin temperature delta');
      }
      return {...base,metric:'skinTemperature',kind:'skin-temperature',unit:'degC',measurementLocation:nativeEnum(record.measurementLocation),timestampsMs,deltasCelsius,...(record.baselineCelsius===undefined?{}:{baselineCelsius:finite(record.baselineCelsius,'skin temperature baseline')})};
    }
    if (record.kind === 'sleep') {
      if (metric !== 'sleep' || !Array.isArray(record.stages)) throw new Error('Invalid sleep record');
      budget.points += record.stages.length; if (budget.points > maxPoints) throw new RangeError('Native health point budget exceeded');
      const stages = record.stages.map(s => {
        time(s.startTimeMs); time(s.endTimeMs);
        if (s.startTimeMs < startTimeMs || s.endTimeMs > endTimeMs || s.endTimeMs < s.startTimeMs || !['unknown', 'awake', 'in-bed', 'asleep', 'light', 'deep', 'rem'].includes(s.stage)) throw new RangeError('Invalid sleep segment');
        return { startTimeMs: s.startTimeMs, endTimeMs: s.endTimeMs, stage: s.stage, nativeStage: integer(s.nativeStage, 0, 10000, 'nativeStage') } as SleepSegment;
      });
      return { ...base, kind: 'sleep', stages };
    }
    if (['sleep','nutrition','bloodPressure','exercise','skinTemperature'].includes(metric) || record.unit !== healthMetrics[metric].unit) throw new Error('Native health unit mismatch');
    if (record.kind === 'quantity') {
      const context:import('./types.js').NativeQuantityContext={};
      if(record.context){for(const key of ['measurementLocation','specimenSource','mealType','relationToMeal','measurementMethod'] as const)if(record.context[key]!==undefined)context[key]=nativeEnum(record.context[key]!);}
      return { ...base, kind: 'quantity', unit: record.unit, value: finite(record.value, 'record value'),...(record.context?{context}:{}) };
    }
    if (record.kind !== 'series' || !['heartRate','power','speed','stepsCadence','cyclingCadence'].includes(metric) || !Array.isArray(record.timestampsMs) || !Array.isArray(record.values) || record.timestampsMs.length !== record.values.length) throw new TypeError('Invalid native health series');
    integer(record.values.length, 1, maxPoints, 'series length'); budget.points += record.values.length;
    if (budget.points > maxPoints) throw new RangeError('Native health point budget exceeded');
    const timestampsMs = new Float64Array(record.values.length), values = new Float64Array(record.values.length);
    for (let i = 0; i < values.length; i++) {
      const t = time(record.timestampsMs[i]);
      if (t < startTimeMs || t > endTimeMs || i && t < timestampsMs[i - 1]) throw new RangeError('Invalid native health sample timestamps');
      timestampsMs[i] = t; values[i] = finite(record.values[i], 'sample value');
    }
    return { ...base, kind: 'series', unit: record.unit, timestampsMs, values };
  }
  function normalizePage<C extends HistoryCursor | ChangesCursor,M extends HealthMetric>(page: NativeHealthPage, metric: M, cursor: (token: string) => C): HealthPage<C,M> {
    assertProvider(page);assertOriginScope(page); if (page.resetRequired) throw new HealthCursorResetRequired(provider, metric);
    if (typeof page.hasMore !== 'boolean' || !Array.isArray(page.changes)) throw new TypeError('Invalid native health page');
    integer(page.changes.length, 0, maxRecords, 'native health change count');
    const budget = { points: 0 };
    // Keep provider change order. Splitting upserts/deletions would lose the final state for repeated IDs.
    const changes: HealthChange[] = page.changes.map(change => {
      if (change.type === 'upsert') return { type: 'upsert', record: normalizeRecord(change.record, metric, budget) };
      if (change.type === 'delete') return { type: 'delete', id: text(change.id, 'deleted record id'), provider, metric, source };
      throw new TypeError('Unknown health change type');
    });
    const nextCursor = page.nextToken === undefined ? undefined : cursor(text(page.nextToken, 'native cursor token', 131072));
    if (page.hasMore && !nextCursor) throw new Error('Native page has more data without a cursor');
    // Each upsert was structurally validated against metric by normalizeRecord above.
    return { provider, metric, source, originAppIds, changes, nextCursor, hasMore: page.hasMore } as HealthPage<C,M>;
  }
  function assertOriginScope(result:{readonly originAppIds?:readonly string[]}){if((originAppIds.length||result.originAppIds!==undefined)&&!sameHealthOriginIds(result.originAppIds,originAppIds))throw new Error('Native bridge did not confirm the requested origin predicate');}
  const cursorBase = (metric: HealthMetric) => ({ version: 2 as const, provider, targetUserId: source.targetUserId, deviceId: source.deviceId, metric,originAppIds });
  const pageRequest = (metric: HealthMetric, size = Math.min(100, maxRecords)): Omit<NativePageRequest, keyof NativeRequest> => { checkMetric(metric, provider); return { metric, pageSize: integer(size, 1, Math.min(500, maxRecords), 'pageSize'), maxRecords, maxPoints,originAppIds }; };
  /** One bounded native history page;the selected metric controls record hints. */
  async function historyPage<M extends HealthMetric>(input: HistoryOptions & {metric:M}): Promise<HealthPage<HistoryCursor,M>> {
    const metric = input.metric, fromTimeMs = time(input.fromTimeMs), toTimeMs = time(input.toTimeMs);
    if (fromTimeMs >= toTimeMs) throw new RangeError('History window must have fromTimeMs < toTimeMs');
    const token = input.cursor ? scopedCursor(input.cursor, metric, 'history', fromTimeMs, toTimeMs) : undefined;
    const request=pageRequest(metric,input.pageSize);
    await ensureOriginFiltering(input.signal);
    const result = await call<NativeHealthPage>('readHistory', { ...request, fromTimeMs, toTimeMs, token }, input.signal);
    return normalizePage(result, metric, token => ({ ...cursorBase(metric), kind: 'history', fromTimeMs, toTimeMs, token }));
  }
  /** One ordered upsert/deletion page with the native metric and checkpoint retained. */
  async function changesPage<M extends HealthMetric>(input: ChangesOptions & {metric:M}): Promise<HealthPage<ChangesCursor,M>> {
    const metric = input.metric;
    const fromTimeMs = input.fromTimeMs ?? input.cursor?.fromTimeMs;
    if (provider === 'healthkit') { if (fromTimeMs === undefined) throw new TypeError('HealthKit changes require an explicit fromTimeMs or matching cursor'); time(fromTimeMs); }
    else {
      if (fromTimeMs !== undefined || !input.cursor) throw new TypeError('Health Connect changes require beginChanges() and a cursor, without a time predicate');
      if (input.pageSize !== undefined) throw new TypeError('Health Connect 1.1 manages changes page size; use maxRecordsPerResponse as a response budget');
    }
    const token = input.cursor ? scopedCursor(input.cursor, metric, 'changes', fromTimeMs) : undefined;
    const request=pageRequest(metric,input.pageSize);
    await ensureOriginFiltering(input.signal);
    const result = await call<NativeHealthPage>('readChanges', { ...request, token, fromTimeMs }, input.signal);
    const page = normalizePage(result, metric, token => ({ ...cursorBase(metric), kind: 'changes', ...(fromTimeMs === undefined ? {} : { fromTimeMs }), token }));
    if (!page.nextCursor) throw new Error('Native changes response omitted its resumable cursor');
    return page;
  }
  return Object.freeze({
    provider, source,originAppIds,
    get closed() { return closed; }, get inFlight() { return active.size; },
    close() { if (closed) return; closed = true; for (const abort of [...active.values()]) abort(); },
    async availability({ signal }: { signal?: AbortSignal } = {}): Promise<HealthClientAvailability> {
      const result = await call<HealthAvailability>('availability', {}, signal); assertProvider(result);
      if (!['available', 'unsupported', 'install-or-update-required'].includes(result.availability) || !['ios', 'android', 'web'].includes(result.platform) || !Array.isArray(result.metrics)) throw new TypeError('Invalid native availability result');
      const f=result.originFiltering;if(f!==undefined&&(!f||f.version!==1||f.appIds!==true||f.history!==true||f.changes!==true))throw new TypeError('Invalid native origin-filter capability');
      originCapabilityConfirmed=result.availability==='available'&&hasOriginCapability(f);
      return { provider, availability: result.availability, platform: result.platform, metrics: result.metrics.map(metric => { checkMetric(metric, provider); return metric; }),originAppIds,originFilterAvailability:result.availability!=='available'?'unsupported':f?'supported':'unconfirmed',...(f?{originFiltering:Object.freeze({...f})}:{}) };
    },
    async readAccess(requested: readonly HealthMetric[], { signal }: { signal?: AbortSignal } = {}) { const selected = metrics(requested); return validatePermissions(await call<HealthPermissions>('readAccess', { metrics: selected }, signal), selected); },
    async requestReadAccess(requested: readonly HealthMetric[], { signal }: { signal?: AbortSignal } = {}) { const selected = metrics(requested); return validatePermissions(await call<HealthPermissions>('requestReadAccess', { metrics: selected }, signal, permissionTimeoutMs), selected); },
    historyPage, changesPage,
    async *history<M extends HealthMetric>(input: HistoryOptions & {metric:M}) {
      const snapshot:HistoryOptions & {metric:M} = { ...input, cursor: input.cursor ? { ...input.cursor,originAppIds:Array.isArray(input.cursor.originAppIds)?[...input.cursor.originAppIds]:[] } : undefined };
      const maxPages = integer(snapshot.maxPages ?? 1000, 1, 100000, 'maxPages');
      for (let n = 0; n < maxPages; n++) {
        const page = await historyPage(snapshot);
        if (page.hasMore && page.nextCursor?.token === snapshot.cursor?.token) throw new Error('Native history cursor did not advance');
        const hasMore = page.hasMore, next = page.nextCursor ? { ...page.nextCursor } : undefined;
        yield page; if (!hasMore) return; snapshot.cursor = next;
      }
      throw new RangeError('History page budget exhausted; resume using the last committed cursor');
    },
    async *changes<M extends HealthMetric>(input: ChangesOptions & {metric:M}) {
      const snapshot:ChangesOptions & {metric:M} = { ...input, cursor: input.cursor ? { ...input.cursor,originAppIds:Array.isArray(input.cursor.originAppIds)?[...input.cursor.originAppIds]:[] } : undefined };
      const maxPages = integer(snapshot.maxPages ?? 1000, 1, 100000, 'maxPages');
      for (let n = 0; n < maxPages; n++) {
        const page = await changesPage(snapshot);
        if (page.hasMore && page.nextCursor?.token === snapshot.cursor?.token) throw new Error('Native changes cursor did not advance');
        const hasMore = page.hasMore, next = page.nextCursor ? { ...page.nextCursor } : undefined;
        yield page; if (!hasMore) return; snapshot.cursor = next;
      }
      throw new RangeError('Changes page budget exhausted; resume using the last committed cursor');
    },
    async beginChanges(metric: HealthMetric, { signal }: { signal?: AbortSignal } = {}): Promise<ChangesCursor> {
      checkMetric(metric, provider); if (provider !== 'health-connect') throw new Error('HealthKit uses changes({fromTimeMs}) with an optional anchor');
      await ensureOriginFiltering(signal);
      const result = await call<{ provider: HealthProvider; token: string;originAppIds?:readonly string[] }>('beginChanges', { metric,originAppIds }, signal); assertProvider(result);assertOriginScope(result);
      return { ...cursorBase(metric), kind: 'changes', token: text(result.token, 'changes token', 131072) };
    }
  });
}
export function createHealthKit(options: HealthClientOptions): Omit<ReturnType<typeof createClient>, 'beginChanges'> {
  const client = createClient('healthkit', options);
  // Copy descriptors rather than values so closed/inFlight remain live getters.
  const descriptors = Object.getOwnPropertyDescriptors(client); delete (descriptors as any).beginChanges;
  return Object.freeze(Object.defineProperties({}, descriptors)) as Omit<typeof client, 'beginChanges'>;
}
export function createHealthConnect(options: HealthClientOptions) { return createClient('health-connect', options); }
/** Stable upsert/deletion key; connection IDs may change between foreground sync sessions. */
export function healthRecordKey(record: Pick<HealthRecord, 'source' | 'provider' | 'metric' | 'id'>): string {
  return JSON.stringify([record.source.targetUserId, record.source.deviceId, record.provider, record.metric, record.id]);
}
