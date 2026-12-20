import { type LocalRoute } from './callback.js';
import type { LocalBufferOptions } from './local.js';
import type { HealthMetric } from './types.js';
import { type SerialConnectionOptions, type SerialConnection } from '../local/serial.js';
import type { ProcessedBlock } from '../processing/processor.js';
export type SerialSetupOptions = Omit<SerialConnectionOptions, 'onBlock' | 'onError' | 'onDisconnect' | 'signal'> & {
    readonly signal?: AbortSignal;
};
/** Worker-owned serial blocks. Declare semantic metric labels explicitly; channel names never imply a sensor modality.
 * setup keeps the existing worker acquisition/filtering configuration. Common getters return one entire ProcessedBlock,
 * preserving processing diagnostics, units, sample rate, clock and typed arrays; raw is the same native worker result.
 * Worker ACK stays held through consumer processing. Between reads a bounded idle buffer can fill, after which producer credit remains held.
 * Call disconnect to release the port/worker. Individual getData metrics consume successive blocks, not one simultaneous snapshot.
 */
export declare function serialDevice<const Metrics extends readonly HealthMetric[]>(metrics: Metrics, bounds?: LocalBufferOptions): import("./callback.js").CallbackDeviceDefinition<SerialSetupOptions, SerialConnection, ProcessedBlock, { [K in Metrics[number]]: LocalRoute<SerialConnection, ProcessedBlock> & {
    select: (block: ProcessedBlock) => ProcessedBlock;
}; }>;
