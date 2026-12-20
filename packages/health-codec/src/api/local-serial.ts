import { allocationBytes } from './local-utils.js';
import { callbackDevice, type LocalCallbacks, type LocalRoute } from './callback.js';
import type { LocalBufferOptions } from './local.js';
import type { HealthMetric } from './types.js';
import { connectSerial, type SerialConnectionOptions, type SerialConnection } from '../local/serial.js';
import type { ProcessedBlock } from '../processing/processor.js';

export type SerialSetupOptions = Omit<
  SerialConnectionOptions,
  'onBlock' | 'onError' | 'onDisconnect' | 'signal'
> & { readonly signal?: AbortSignal };
/** Worker-owned serial blocks. Declare semantic metric labels explicitly; channel names never imply a sensor modality.
 * setup keeps the existing worker acquisition/filtering configuration. Common getters return one entire ProcessedBlock,
 * preserving processing diagnostics, units, sample rate, clock and typed arrays; raw is the same native worker result.
 * Worker ACK stays held through consumer processing. Between reads a bounded idle buffer can fill, after which producer credit remains held.
 * Call disconnect to release the port/worker. Individual getData metrics consume successive blocks, not one simultaneous snapshot.
 */
export function serialDevice<const Metrics extends readonly HealthMetric[]>(
  metrics: Metrics,
  bounds: LocalBufferOptions = {},
) {
  if (!Array.isArray(metrics) || !metrics.length || new Set(metrics).size !== metrics.length)
    throw new TypeError('Declare unique serial metric labels');
  const routes = Object.fromEntries(
    metrics.map((metric) => [metric, { select: (block: ProcessedBlock) => block }]),
  ) as {
    [K in Metrics[number]]: LocalRoute<SerialConnection, ProcessedBlock> & {
      select: (block: ProcessedBlock) => ProcessedBlock;
    };
  };
  return callbackDevice({
    id: 'threaded-serial',
    transport: 'serial',
    ...bounds,
    connect: (input: SerialSetupOptions, events: LocalCallbacks<ProcessedBlock>, signal: AbortSignal) =>
      connectSerial({
        ...input,
        signal,
        onBlock: events.push,
        onError: events.fail,
        onDisconnect: () => events.fail(),
      }),
    retainedBytes: (block: ProcessedBlock) => allocationBytes(block.channels.map((c) => c.values.buffer)),
    routes,
  });
}
