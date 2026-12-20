import { callbackDevice } from '../../api/callback.js';
import type { LocalCallbacks } from '../../api/callback.js';
import { connectBangle } from './bluetooth/index.js';
import type {
  BangleBatch,
  BangleBatchFor,
  BangleOptions,
  BangleConnection,
  BangleStream,
} from './bluetooth/index.js';
import { allocationBytes } from '../../api/local-utils.js';
import type { LocalBufferOptions } from '../../api/local.js';
export type BangleSetupOptions = Omit<BangleOptions, 'onBatch' | 'onError' | 'onDisconnect' | 'signal'> & {
  readonly signal?: AbortSignal;
};
const bangleRoute = <S extends BangleStream>(stream: S) => ({
  select: (batch: BangleBatch) => (batch.stream === stream ? (batch as BangleBatchFor<S>) : undefined),
  start: (connection: BangleConnection) => connection.start([stream]),
  stop: (connection: BangleConnection) => connection.stop(),
});
/** Foreground Bangle companion with all five native streams. setup connects/handshakes; each common read/stream starts only its selected event.
 * PPG includes raw/filt counts and vendor bpm/confidence; no inferred HRV or physical-voltage scale.
 * Reads return one full native batch; streams hold companion credit until the consumer advances.
 * Native ping, capabilities and controls remain on api.connection(); lastStopResult preserves discardedSamples.
 * @see ../../../docs/wearables/BANGLE.md
 */
export function bangleDevice(bounds: LocalBufferOptions = {}) {
  return callbackDevice({
    id: 'bangle',
    transport: 'bluetooth',
    ...bounds,
    bufferWhileIdle: false,
    connect: (input: BangleSetupOptions, events: LocalCallbacks<BangleBatch>, signal: AbortSignal) =>
      connectBangle({
        ...input,
        signal,
        onBatch: events.push,
        onError: events.fail,
        onDisconnect: () => events.fail(),
      }),
    retainedBytes: (batch: BangleBatch) =>
      allocationBytes([batch.timestampsMs.buffer, ...batch.channels.map((c) => c.values.buffer)]),
    routes: {
      ppg: bangleRoute('ppg'),
      heartRate: bangleRoute('heartRate'),
      accelerometer: bangleRoute('accelerometer'),
      magnetometer: bangleRoute('magnetometer'),
      pressure: bangleRoute('pressure'),
    },
  });
}
