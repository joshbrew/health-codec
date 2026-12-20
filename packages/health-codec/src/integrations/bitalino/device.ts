import { pullDevice } from '../../api/pull.js';
import type { HealthMetric } from '../../api/types.js';
import type { BitalinoChannel, BitalinoModel } from './codec.js';
import { BitalinoError, bitalinoChannels } from './codec.js';
import { connectBitalino } from './client.js';
import type { BitalinoOptions, BitalinoConnection, BitalinoBatch } from './client.js';
import { metricKeys } from '../../api/local-utils.js';
type Setup<M extends BitalinoModel> = Omit<BitalinoOptions<M>, 'model' | 'channels' | 'sampleRateHz'>;
/** Typed common device with only mapped getters (e.g. {ecg:[0],emg:[1]}).
 * Selecting an ADC channel does not prove sensor identity or calibrate counts. All mapped channels
 * are acquired together; each getter consumes a new batch and raw retains every selected channel.
 * Host-pinned source/openPort cannot be retargeted by setup. start opens an idle port;
 * the first read starts acquisition. disconnect sends a best-effort stop and releases the port.
 */
export function bitalinoDevice<const Model extends BitalinoModel, const Mapping extends Partial<Record<HealthMetric, readonly BitalinoChannel[]>>>(model: Model, mapping: Mapping, options: Pick<BitalinoOptions<Model>, 'sampleRateHz'> & Partial<Setup<Model>>) {
  options = { ...options };
  const keys = metricKeys(mapping), selected = Object.fromEntries(keys.map(key => [key, bitalinoChannels(mapping[key as keyof Mapping] as readonly BitalinoChannel[])])), channels = bitalinoChannels([...new Set(Object.values(selected).flat())]);
  if (!['bitalino-1', 'bitalino-2', 'bitalino-52'].includes(model) || ![1, 10, 100, 1000].includes(options.sampleRateHz)) throw new BitalinoError('input');
  type Routes = { [K in Extract<keyof Mapping, HealthMetric>]: { read: (c: BitalinoConnection<Model>) => Promise<BitalinoBatch>; select: (b: BitalinoBatch) => BitalinoBatch } };
  const routes = Object.fromEntries(keys.map(key => [key, {
    read: (connection: BitalinoConnection<Model>) => connection.read(),
    select: (batch: BitalinoBatch) => ({ ...batch, analog: selected[key].map(id => batch.analog.find(row => row.channel === id)!) }),
  }])) as unknown as Routes;
  return pullDevice<Partial<Setup<Model>>, BitalinoConnection<Model>, BitalinoBatch, Routes>({ id: `bitalino:${model}`, transport: 'bitalino-byte-port', routes,
    connect: (input: Partial<Setup<Model>>, signal: AbortSignal): Promise<BitalinoConnection<Model>> => {
      const source = options.source ?? input.source, openPort = options.openPort ?? input.openPort;
      if (!source || typeof openPort !== 'function') throw new BitalinoError('input');
      if (options.source && input.source && ['targetUserId', 'connectionId', 'deviceId', 'transport'].some(k => options.source![k as keyof typeof source] !== input.source![k as keyof typeof source])) throw new BitalinoError('ownership');
      return connectBitalino({ ...options, ...input, source, openPort, sampleRateHz: options.sampleRateHz, model, channels, signal });
    },
  });
}
