import { callbackDevice } from '../../api/callback.js';
import type { LocalCallbacks } from '../../api/callback.js';
import type { LocalBufferOptions } from '../../api/local.js';
import { connectNeurosity } from './sdk/client.js';
import type { NeurosityFactory, NeurositySetup, NeurosityConnection } from './sdk/client.js';
import type { NeurosityEegStream, NeurosityEventStream, NeurositySdk, NeurosityReading, NeurosityReadingFor } from './sdk/models.js';
import { neurosityReadingBytes } from './sdk/validate.js';
import { NeurosityError } from './sdk/validate.js';
/** Setup may omit values pinned by the host's factory. Identity mismatches fail before creating an SDK. */
export type NeurosityDeviceSetup<Sdk extends NeurositySdk> = Partial<NeurositySetup<Sdk>>;
/** Common EEG/motion/events workflow. Default EEG is rawUnfiltered; raw is device-filtered.
 * .api.connection().sdk preserves the exact supplied SDK type, including native controls and model-specific operations.
 * SDK cloud authentication and fallback remain real cloud access, even when Bluetooth carries samples.
 */
export function neurosityDevice<Sdk extends NeurositySdk, Eeg extends NeurosityEegStream = 'rawUnfiltered'>(options: NeurosityFactory<Sdk> & LocalBufferOptions & Partial<NeurositySetup<Sdk>> & { readonly eeg?: Eeg; readonly events?: readonly NeurosityEventStream[] }) {
  options = { ...options };
  const eeg = options.eeg ?? 'rawUnfiltered';
  const events = [...(options.events ?? ['status', 'signalQuality', 'streamingState'])];
  if (!['raw', 'rawUnfiltered', 'psd', 'powerByBand'].includes(eeg) || !events.length || new Set(events).size !== events.length || events.some(k => !['signalQuality', 'signalQualityV2', 'status', 'settings', 'focus', 'calm', 'osVersion', 'streamingState'].includes(k))) throw new TypeError('Invalid Neurosity routes');
  return callbackDevice({
    id: 'neurosity', transport: 'neurosity-sdk', bufferWhileIdle: false,
    maxBufferedReadings: options.maxBufferedReadings, maxBufferedBytes: options.maxBufferedBytes,
    connect: (input: NeurosityDeviceSetup<Sdk>, callbacks: LocalCallbacks<NeurosityReading>, signal: AbortSignal): Promise<NeurosityConnection<Sdk>> => {
      if (options.deviceId !== undefined && input.deviceId !== undefined && options.deviceId !== input.deviceId || options.expectedUserId !== undefined && input.expectedUserId !== undefined && options.expectedUserId !== input.expectedUserId) throw new NeurosityError('identity-changed');
      const deviceId = options.deviceId ?? input.deviceId, authenticate = options.authenticate ?? input.authenticate;
      if (typeof deviceId !== 'string' || typeof authenticate !== 'function') throw new TypeError('Configure Neurosity device and authentication in the host factory or setup');
      return connectNeurosity({ ...options, deviceId, authenticate, expectedUserId: options.expectedUserId ?? input.expectedUserId, signal, onReading: callbacks.push, onError: callbacks.fail });
    },
    retainedBytes: neurosityReadingBytes,
    routes: {
      eeg: { select: (r: NeurosityReading) => r.kind === eeg ? (r as NeurosityReadingFor<Eeg>).native : undefined, start: (c: NeurosityConnection<Sdk>) => c.start([eeg]), stop: (c: NeurosityConnection<Sdk>) => c.stop() },
      accelerometer: { select: (r: NeurosityReading) => r.kind === 'accelerometer' ? r.native : undefined, start: (c: NeurosityConnection<Sdk>) => c.start(['accelerometer']), stop: (c: NeurosityConnection<Sdk>) => c.stop() },
      events: { select: (r: NeurosityReading) => events.includes(r.kind as NeurosityEventStream) ? r as Exclude<NeurosityReading, NeurosityReadingFor<NeurosityEegStream | 'accelerometer'>> : undefined, start: (c: NeurosityConnection<Sdk>) => c.start(events), stop: (c: NeurosityConnection<Sdk>) => c.stop() },
    },
  });
}
