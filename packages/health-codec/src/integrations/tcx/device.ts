import { healthReady, healthReading } from '../../api/index.js';
import type { HealthFailure, HealthOperationContext, HealthPayload } from '../../api/types.js';
import { readTcx, type HealthXmlInput, type HealthXmlOptions, type FitnessXmlEvent, type FitnessXmlPoint } from '../../files/health-xml.js';
import { readXml } from '../../files/xml.js';
import { HealthImportError, importInteger } from '../../files/binary.js';

export type TcxDeviceOptions = Omit<HealthXmlOptions, 'signal' | 'allowInternalDoctype'>;
export interface TcxRequest { readonly signal?: AbortSignal }
export interface TcxSession { readonly closed: boolean }
export type TcxHeartRatePoint = FitnessXmlPoint & { readonly heartRateBpm: number };
export type TcxCadencePoint = FitnessXmlPoint & { readonly cadencePerMinute: number };
export type TcxSpeedPoint = FitnessXmlPoint & { readonly speedMetersPerSecond: number };
export type TcxPowerPoint = FitnessXmlPoint & { readonly powerWatts: number };
type Payload<T> = HealthPayload<T, FitnessXmlEvent>;
type Context = HealthOperationContext<TcxSession>;

/** Finite, replayable TCXv2 handle over the existing canonical XML reader.
 * Each getter returns the first matching record; each stream replays from the beginning to checked EOF.
 * One operation at a time. For all fields in one scan, stream activity and dispatch point fields yourself.
 * Exact source time text, missing fields and selected raw XML/extensions are retained; no XSD/clinical validity claim.
 */
export function tcxDevice(options: TcxDeviceOptions = {}) {
  const limits = { maxBytes: [64 * 1024 ** 2, 8 * 1024 ** 3], maxTokenChars: [1024 ** 2, 16 * 1024 ** 2], maxDepth: [64, 256], maxAttributes: [256, 4096], maxEvents: [2_000_000, 100_000_000], maxRecordChars: [256 * 1024, 64 * 1024 ** 2], maxRecordNodes: [8192, 1_000_000] } as const;
  if (!options || ![Object.prototype, null].includes(Object.getPrototypeOf(options))) throw new HealthImportError('input');
  const config: Record<string, number> = {};
  for (const key of Reflect.ownKeys(options)) {
    const field = Object.getOwnPropertyDescriptor(options, key)!;
    if (typeof key !== 'string' || !Object.hasOwn(limits, key) || !field.enumerable || !('value' in field)) throw new HealthImportError('input');
  }
  for (const [key, [fallback, max]] of Object.entries(limits)) config[key] = importInteger(options[key as keyof TcxDeviceOptions] ?? fallback, key === 'maxTokenChars' ? 64 : 1, max);
  let active: { session: TcxSession; input?: HealthXmlInput; life: AbortController; closed: boolean; busy: boolean } | undefined;
  function selected(context: Context) {
    if (!active || active.session !== context.session || active.closed) throw new HealthImportError('input');
    if (context.signal.aborted) throw new HealthImportError('aborted');
    return active;
  }
  async function* scan<T>(project: (event: FitnessXmlEvent) => T | undefined, request: TcxRequest | undefined, context: Context): AsyncGenerator<Payload<T>> {
    if (request !== undefined) {
      if (!request || ![Object.prototype, null].includes(Object.getPrototypeOf(request))) throw new HealthImportError('input');
      for (const key of Reflect.ownKeys(request)) {
        const field = Object.getOwnPropertyDescriptor(request, key)!;
        if (key !== 'signal' || !field.enumerable || !('value' in field) || field.value !== undefined && !(field.value instanceof AbortSignal)) throw new HealthImportError('input');
      }
    }
    const state = selected(context);
    if (state.busy) throw Object.assign(new Error('TCX reader busy'), { code: 'busy' });
    state.busy = true;
    const signal = AbortSignal.any([context.signal, state.life.signal]);
    try {
      for await (const event of readTcx(state.input!, { ...config, signal, allowInternalDoctype: false })) {
        if (state.closed || signal.aborted || state !== active) throw new HealthImportError('aborted');
        const data = project(event);
        if (data !== undefined) yield healthReading(data, event);
      }
      if (state.closed || signal.aborted) throw new HealthImportError('aborted');
    } finally { state.busy = false;if (state.closed) state.input = undefined; }
  }
  async function first<T>(project: (event: FitnessXmlEvent) => T | undefined, request: TcxRequest | undefined, context: Context): Promise<Payload<T> | HealthFailure> {
    const iterator = scan(project, request, context);
    try {
      const result = await iterator.next();
      return result.done ? { status: 'unsupported', source: context.source, operation: 'tcx:first', code: 'field-unavailable' } : result.value;
    } finally { await iterator.return(undefined); }
  }
  const activity = (e: FitnessXmlEvent) => e;
  const heartRate = (e: FitnessXmlEvent) => e.kind === 'point' && e.point.heartRateBpm !== undefined ? e.point as TcxHeartRatePoint : undefined;
  const cadence = (e: FitnessXmlEvent) => e.kind === 'point' && e.point.cadencePerMinute !== undefined ? e.point as TcxCadencePoint : undefined;
  const speed = (e: FitnessXmlEvent) => e.kind === 'point' && e.point.speedMetersPerSecond !== undefined ? e.point as TcxSpeedPoint : undefined;
  const power = (e: FitnessXmlEvent) => e.kind === 'point' && e.point.powerWatts !== undefined ? e.point as TcxPowerPoint : undefined;
  return Object.freeze({
    id: 'tcx', transport: 'file' as const,
    /** The same canonical native reader and namespace-aware XML tooling; caller owns input and any raw custom scans. */
    api: Object.freeze({ readTcx, readXml }),
    setup(input: HealthXmlInput) {
      if (active && (!active.closed || active.busy)) throw Object.assign(new Error('TCX reader busy'), { code: 'busy' });
      if (!(typeof input === 'string' || input instanceof Uint8Array || typeof Blob !== 'undefined' && input instanceof Blob || input && typeof input === 'object' && 'read' in input && typeof input.read === 'function' && Number.isSafeInteger(input.size) && input.size >= 0)) throw new HealthImportError('input');
      const life = new AbortController();
      const state = { input: input as HealthXmlInput | undefined, life, closed: false, busy: false, session: undefined as unknown as TcxSession };
      state.session = Object.freeze({ get closed() { return state.closed; } });active = state;return healthReady(state.session);
    },
    disconnect(context: Context) {
      if (active?.session === context.session) { active.closed = true;active.life.abort();if (!active.busy) active.input = undefined; }
    },
    /** FIRST native TCX metadata/point record. Use stream('activity') for a complete single scan. */
    getActivity: (q: TcxRequest | undefined, c: Context) => first(activity, q, c),
    /** FIRST point with native HeartRateBpm. Absence is explicit, never synthesized from a course. */
    getHeartRate: (q: TcxRequest | undefined, c: Context) => first(heartRate, q, c),
    /** FIRST point with core TCX Cadence; other cadence extension meanings remain in raw XML. */
    getCadence: (q: TcxRequest | undefined, c: Context) => first(cadence, q, c),
    /** FIRST point with the recognized ActivityExtension/v2 Speed field. */
    getSpeed: (q: TcxRequest | undefined, c: Context) => first(speed, q, c),
    /** FIRST point with the recognized ActivityExtension/v2 Watts field, including zero. */
    getPower: (q: TcxRequest | undefined, c: Context) => first(power, q, c),
    streams: Object.freeze({
      activity: (q: TcxRequest | undefined, c: Context) => scan(activity, q, c),
      heartRate: (q: TcxRequest | undefined, c: Context) => scan(heartRate, q, c),
      cadence: (q: TcxRequest | undefined, c: Context) => scan(cadence, q, c),
      speed: (q: TcxRequest | undefined, c: Context) => scan(speed, q, c),
      power: (q: TcxRequest | undefined, c: Context) => scan(power, q, c),
    }),
  });
}
