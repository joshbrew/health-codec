import { CloudError } from '../../../cloud/helpers.js';
import type { CloudContext, CloudResponse } from '../../../cloud/types.js';
import type * as M from './models.js';
import { honorCollectionField, honorCollectionLimit, honorSampleRecords, honorStatisticRecords } from './records.js';
export * from './models.js';
export const honorHealthOrigins = Object.freeze({ production: 'https://health-api.cloud.hihonor.com', sandbox: 'https://healthsvc-test-drru.platform.hihonorcloud.com' });
const scope = (name: string) => `https://www.hihonor.com/healthkit/${name}.read`;
export const honorSampleScopes = Object.freeze({ HEART_RATE: scope('heartrate'), BLOOD_GLUCOSE: scope('bloodglucose'), BLOOD_PRESSURE: scope('bloodpressure'), BLOOD_OXYGEN: scope('oxygensaturation'), WEIGHT: scope('weight'), HEIGHT: scope('height'), STRESS: scope('stress'), OXYGEN_MAX: scope('pulmonary'), TEMPERATURE: scope('bodytemperature') });
export const honorStatisticScopes = Object.freeze({ STEPS: scope('step'), CALORIES: scope('calories'), STRENGTH: scope('strength'), DISTANCE: scope('distance'), ALTITUDE: scope('distance'), HEART_RATE: scope('heartrate'), STRESS: scope('stress'), BLOOD_OXYGEN: scope('oxygensaturation') });
export const honorHealthScopes = Object.freeze({ SLEEP: scope('sleep'), MENSTRUAL_CYCLE: scope('reproductive') });
export const honorSportTypes = Object.freeze(['RECORD_RUNNING_OUTDOOR', 'RECORD_RUNNING_INDOOR', 'RECORD_WALKING_OUTDOOR', 'RECORD_RIDING', 'RECORD_JUMP_ROPE'] as const);
export type HonorSampleType = keyof typeof honorSampleScopes;
export type HonorStatisticType = keyof typeof honorStatisticScopes;
export type HonorHealthType = keyof typeof honorHealthScopes;
export type HonorSportType = (typeof honorSportTypes)[number];
/** Explicit UTC query milliseconds. End must be before the context's current time. No silent truncation/default window. */
export interface HonorTimeRange { readonly fromMs: number; readonly toMs: number; readonly signal?: AbortSignal }
/** Exact native collection key observed in your approved account response. Most keys are not specified by the public endpoint examples. */
export interface HonorCollectionQuery extends HonorTimeRange { readonly field: string; /** Default 10000, maximum 100000. */ readonly maxRecords?: number }
export interface HonorSampleQuery extends HonorTimeRange { readonly dataTypes: readonly [HonorSampleType] }
export interface HonorStatisticQuery extends HonorTimeRange { readonly dataTypes: readonly HonorStatisticType[] }
export interface HonorHealthQuery extends HonorTimeRange { readonly dataTypes: readonly HonorHealthType[] }
export interface HonorSportQuery extends HonorTimeRange { readonly dataTypes: readonly HonorSportType[] }
export interface HonorClientOptions {
  readonly appId: string;
  /** Host-only registered secretId, UTF-8. Never expose this client in a browser/page or return config in diagnostics. */
  readonly secretId: string;
  readonly environment?: 'production' | 'sandbox';
  /** Additional response object/array-entry budget, including nested workouts. Transport must separately bound bytes/deadline. Default 100000. */
  readonly maxEntries?: number;
}
/** Resolve fresh host-authorized credentials/subject on each call. Link signal into the bounded transport; never accept a request-supplied subject/context. */
export type HonorContextFactory = (input: { readonly signal?: AbortSignal }) => CloudContext | Promise<CloudContext>;
const object = (v: unknown): Record<string, unknown> => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new CloudError('protocol');
  return v as Record<string, unknown>;
};
const text = (v: unknown, max: number): string => {
  if (typeof v !== 'string' || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw new CloudError('invalid-input');
  return v;
};
const integer = (v: unknown, min: number, max: number): number => {
  if (!Number.isSafeInteger(v) || (v as number) < min || (v as number) > max) throw new CloudError('invalid-input');
  return v as number;
};
const aborted = (...signals: (AbortSignal | undefined)[]) => { if (signals.some(s => s?.aborted)) throw new CloudError('closed'); };
const fields = (q: unknown) => {
  if (!q || typeof q !== 'object' || Array.isArray(q) || Object.keys(q).some(k => !['fromMs', 'toMs', 'dataTypes', 'signal'].includes(k))) throw new CloudError('invalid-input');
};
/** Four documented HONOR POST reads. No Huawei routes, implicit login/refresh, fetch, scheduler or native SDK is loaded. */
export function createHonorClient(getContext: HonorContextFactory, options: HonorClientOptions) {
  if (typeof getContext !== 'function') throw new CloudError('invalid-input');
  const appId = text(options.appId, 256), secretId = text(options.secretId, 4096), environment = options.environment ?? 'production';
  if (environment !== 'production' && environment !== 'sandbox') throw new CloudError('invalid-input');
  const maxEntries = integer(options.maxEntries ?? 100000, 1, 1000000);
  let key: Promise<CryptoKey> | undefined;
  const signature = async (openId: string) => {
    // Lazy import once; no key import, SDK startup or IO during module/factory creation.
    key ??= globalThis.crypto.subtle.importKey('raw', new TextEncoder().encode(secretId), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const bytes = new Uint8Array(await globalThis.crypto.subtle.sign('HMAC', await key, new TextEncoder().encode(openId)));
    return btoa(String.fromCharCode(...bytes));
  };
  const read = async <Data extends M.HonorData>(path: string, q: HonorTimeRange & { readonly dataTypes: readonly string[] }, allowed: Readonly<Record<string, string>>, days: number, single = false): Promise<CloudResponse<M.HonorResult<Data>>> => {
    fields(q);
    const startTime = integer(q.fromMs, 0, Number.MAX_SAFE_INTEGER), endTime = integer(q.toMs, startTime + 1, Math.min(Number.MAX_SAFE_INTEGER, startTime + days * 86400000));
    if (q.signal !== undefined && !(q.signal instanceof AbortSignal)) throw new CloudError('invalid-input');
    if (!Array.isArray(q.dataTypes) || !q.dataTypes.length || q.dataTypes.length > (single ? 1 : Object.keys(allowed).length) || new Set(q.dataTypes).size !== q.dataTypes.length || q.dataTypes.some(t => typeof t !== 'string' || !Object.hasOwn(allowed, t))) throw new CloudError('invalid-input');
    // Snapshot before awaiting host code: later query mutations cannot change signed/requested scope or range.
    const dataTypes = [...q.dataTypes], signal = q.signal;
    aborted(signal);
    let context: CloudContext;
    try { context = await getContext({ signal }); } catch { aborted(signal);throw new CloudError('unauthorized'); }
    aborted(signal, context.signal);
    if (context.target.providerId !== 'honor' || context.target.environment !== environment) throw new CloudError('forbidden');
    const openId = text(context.target.providerUserId, 2048), accessToken = text(context.credential.accessToken, 16384);
    if (context.credential.kind !== 'oauth2') throw new CloudError('unauthorized');
    integer(context.nowMs, 1, Number.MAX_SAFE_INTEGER);
    if (endTime >= context.nowMs) throw new CloudError('invalid-input');
    if (context.credential.expiresAtMs !== undefined && integer(context.credential.expiresAtMs, 0, Number.MAX_SAFE_INTEGER) <= context.nowMs) throw new CloudError('reauthorization-required');
    if (dataTypes.some(t => !context.credential.scopes.includes(allowed[t]))) throw new CloudError('forbidden');
    let secretData: string;
    try { secretData = await signature(openId); } catch { throw new CloudError('provider-error'); }
    aborted(signal, context.signal);
    let response: CloudResponse;
    try { response = await context.request({ url: `${honorHealthOrigins[environment]}/health/data/bridge/open/${path}`, method: 'POST', headers: { 'content-type': 'application/json' }, numericMode: 'lossless-integers', body: JSON.stringify({ startTime, endTime, dataTypes, openId, appId, accessToken, secretData }) }); }
    catch (e) { aborted(signal, context.signal);if (e instanceof CloudError) throw e;throw new CloudError('provider-error'); }
    aborted(signal, context.signal);
    const result = object(response.data), code = result.code;
    if (typeof code !== 'string') throw new CloudError('protocol');
    if (code !== '200') throw new CloudError(code === '10012' ? 'reauthorization-required' : ['10022', '10023'].includes(code) ? 'forbidden' : ['999', '10100'].includes(code) ? 'transient' : 'provider-error');
    const data = object(result.data);
    if (result.message !== undefined && typeof result.message !== 'string') throw new CloudError('protocol');
    if (data.scopes !== undefined && (!Array.isArray(data.scopes) || data.scopes.some(v => typeof v !== 'string'))) throw new CloudError('protocol');
    validateData(data, maxEntries);
    // Shape checks cover the documented fields; this is not an exhaustive vendor schema validator.
    return response as unknown as CloudResponse<M.HonorResult<Data>>;
  };
  const sports = Object.fromEntries(honorSportTypes.map(t => [t, scope('activityrecord')]));
  const sampleSets = (q: HonorSampleQuery) => read<M.HonorSampleData>('sampleSets', q, honorSampleScopes, 7, true);
  const statisticSets = (q: HonorStatisticQuery) => read<M.HonorStatisticData>('sportStat', q, honorStatisticScopes, 7);
  return Object.freeze({
    /** Exactly one of nine sample selectors; max seven days/request, documented history 180 days. Endpoint example names only heartRateData; use sampleRecords with an observed collection key for other separately documented row contracts. */
    sampleSets,
    /** Daily totals; max seven-day range. Endpoint example names only stepData; statisticRecords applies the other published row contracts to an observed collection key. */
    statistics: statisticSets,
    /** Select one published sample row contract and an exact observed collection. Returns typed rows plus the same raw native response; no guessed collection name, conversion or clone. */
    sampleRecords: async <T extends HonorSampleType>(type: T, q: HonorCollectionQuery) => {
      const { field, maxRecords, ...range } = q;honorCollectionField(field);honorCollectionLimit(maxRecords);
      if (!Object.hasOwn(honorSampleScopes, type)) throw new CloudError('invalid-input');
      const raw = await sampleSets({ ...range, dataTypes: [type] });return { data: honorSampleRecords(type, raw, field, maxRecords), raw };
    },
    /** One statistic row contract, using an observed collection key; original envelope is retained in raw. */
    statisticRecords: async <T extends HonorStatisticType>(type: T, q: HonorCollectionQuery) => {
      const { field, maxRecords, ...range } = q;honorCollectionField(field);honorCollectionLimit(maxRecords);
      if (!Object.hasOwn(honorStatisticScopes, type)) throw new CloudError('invalid-input');
      const raw = await statisticSets({ ...range, dataTypes: [type] });return { data: honorStatisticRecords(type, raw, field, maxRecords), raw };
    },
    /** Sleep/cycle daily records; max 30 days. First-authorization history is documented as today only. Scope table and REST page disagree about web eligibility: approval remains required. */
    healthRecords: (q: HonorHealthQuery) => read<M.HonorHealthData>('healthRecord', q, honorHealthScopes, 30),
    /** Five documented workout selectors; seven days/request, 90-day history. Returned workout seconds and detail units remain native. Extra authorized HR/location/etc fields depend on their grants. */
    sportRecords: (q: HonorSportQuery) => read<M.HonorSportData>('sportRecord', q, sports, 7),
  });
}
export type HonorClient = ReturnType<typeof createHonorClient>;

// Validate documented projections iteratively; budgets include unknown extensions and prevent recursive stack exhaustion.
// Unknown field names have no fabricated interpretation. Numeric/string timestamp tokens are never coerced.
type Shape = { readonly numbers?: readonly string[]; readonly times?: readonly string[]; readonly strings?: readonly string[]; readonly children?: Readonly<Record<string, readonly [Shape, boolean]>> };
// One immutable description is shared across calls; validation does not allocate a fresh schema per poll.
  const interval = ['startTime', 'endTime'], segment: Shape = { numbers: ['d', 't'], times: ['s', 'e'] };
  const numberFields = (names: string): Shape => ({ numbers: names.split(' ') });
  const shape: Shape = { children: {
    heartRateData: [{ times: interval, children: { detail: [numberFields('dynamicHeartRate restingHeartRate'), false] } }, true],
    stepData: [{ times: interval, numbers: ['steps'] }, true],
    menstrualCycleData: [{ times: interval, numbers: ['status', 'subStatus', 'volume', 'level'] }, true],
    sleepData: [{ times: [...interval, 'sleepTimestamp', 'wakeupTimestamp'], numbers: ['deepSleep', 'lightSleep', 'remSleep', 'wideAwake', 'sporadicNaps', 'awakeTimes', 'sleepType', 'sleepQuality', 'respiratoryQuality', 'deepSleepContinue'], strings: ['extraInfo'], children: { nightSegment: [segment, true], napSegment: [segment, true] } }, true],
    sportRecord: [{ times: interval, strings: ['dataType'], children: {
      recPreview: [{ times: interval, numbers: ['consumeKcal', 'distance', 'sportTime', 'speed', 'step', 'avgHeartRate'] }, false],
      recDetail: [{ children: {
        summaryEntity: [numberFields('totalTime activityTime totalDropHeight totalRiseHeight highestAltitude lowestAltitude avgPower sportsLoad avgCadence maxCadence tripped longestStreak'), false],
        tracePointEntityList: [{ times: ['timestamp'], numbers: ['accuracy', 'altitude', 'barometerAltitude', 'directionAngle', 'flag', 'longitude', 'latitude', 'speed'] }, true],
        workoutPaceEntityList: [{ strings: ['paceId', 'recordId'], numbers: ['paceIndex'], children: { paceDataList: [numberFields('distance distanceTail pace pointCount unit'), true] } }, true],
        detailDataList: [{ times: interval, strings: ['recordId', 'heartRateSource'], numbers: ['index', 'interval'], children: { detailDataList: [numberFields('elevation heartRate jumpSpeed speed stepFrequency swimEfficiency trashFrequency fatBurnRate sugarBurnRate instantCadence instantPower instantStrokeRate instantaneousPace'), true] } }, true],
        sectionDataEntityList: [{ strings: ['actionId', 'actionName'], numbers: ['index', 'heartRate', 'avgSpeed', 'maxSpeed', 'pace', 'cadence', 'stepLength', 'distance', 'resultType', 'resultValue', 'groundContactTime', 'groundImpactAcceleration', 'time', 'targetValue', 'totalRise', 'totalDescend'] }, true],
        externEntity: [{ numbers: ['mapType', 'fatigueLevel'], strings: ['countryCode'] }, false],
      } }, false],
    } }, true],
  } };
function validateData(data: Record<string, unknown>, maxEntries: number) {
  const pending: { value: unknown; shape?: Shape; depth: number }[] = [{ value: data, shape, depth: 0 }];
  let entries = 0;
  while (pending.length) {
    const current = pending.pop()!;
    if (++entries > maxEntries || current.depth > 64) throw new CloudError('capacity');
    const v = current.value;
    if (v === null || typeof v !== 'object') continue;
    if (Array.isArray(v)) { if (v.length > maxEntries - entries - pending.length) throw new CloudError('capacity');for (const child of v) pending.push({ value: child, shape: current.shape, depth: current.depth + 1 });continue; }
    const row = object(v), s = current.shape;
    for (const k of s?.numbers ?? []) if (row[k] !== undefined && row[k] !== null && (typeof row[k] !== 'number' || !Number.isFinite(row[k]))) throw new CloudError('protocol');
    for (const k of s?.times ?? []) if (row[k] !== undefined && row[k] !== null && !(typeof row[k] === 'number' && Number.isSafeInteger(row[k]) || typeof row[k] === 'string' && /^-?(0|[1-9]\d{0,127})$/.test(row[k] as string))) throw new CloudError('protocol');
    for (const k of s?.strings ?? []) if (row[k] !== undefined && row[k] !== null && typeof row[k] !== 'string') throw new CloudError('protocol');
    const keys = Object.keys(row);
    if (keys.length > maxEntries - entries - pending.length) throw new CloudError('capacity');
    for (const k of keys) {
      const child = row[k];
      const childShape = s?.children?.[k];
      if (childShape && child !== undefined && child !== null) {
        if (childShape[1] ? !Array.isArray(child) || child.some(v => !v || typeof v !== 'object' || Array.isArray(v)) : !child || typeof child !== 'object' || Array.isArray(child)) throw new CloudError('protocol');
      }
      pending.push({ value: child, shape: childShape?.[0], depth: current.depth + 1 });
    }
  }
}
