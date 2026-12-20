import { createSource, type SourceIdentity } from '../../core/index.js';
import { integer } from '../../processing/filters.js';
import type { ProcessorOptions } from '../../processing/processor.js';

export interface SerialPortInfo { usbVendorId?: number; usbProductId?: number; bluetoothServiceClassId?: string }
export interface SerialOpenOptions {
  baudRate: number; bufferSize?: number; dataBits?: 7 | 8; stopBits?: 1 | 2; parity?: 'none' | 'even' | 'odd'; flowControl?: 'none' | 'hardware';
}
export interface SerialPortHandle {
  getInfo(): SerialPortInfo;
  readonly readable: ReadableStream<Uint8Array> | null;
  open(options: SerialOpenOptions): Promise<void>;
  close(): Promise<void>;
}
export interface SerialWorkerConfig {
  source: SourceIdentity; selection: SerialPortInfo; open: SerialOpenOptions;
  profile: string; settings: unknown; batchSamples?: number; maxInFlight?: number; maxReadBytes?: number;
  processing?: ProcessorOptions;
}
export function validateSerialOptions(config: SerialWorkerConfig): void {
  createSource(config.source);
  integer(config.open.baudRate, 1, 100_000_000, 'baudRate');
  integer(config.open.bufferSize ?? 65536, 1, 16_777_216, 'bufferSize');
  integer(config.batchSamples ?? 128, 1, 65536, 'batchSamples');
  integer(config.maxInFlight ?? 2, 1, 16, 'maxInFlight');
  integer(config.maxReadBytes ?? 1_048_576, 1, 16_777_216, 'maxReadBytes');
  if (typeof config.profile !== 'string' || !config.profile.trim()) throw new TypeError('Serial profile required');
  if (config.open.dataBits !== undefined && ![7, 8].includes(config.open.dataBits)) throw new RangeError('Invalid dataBits');
  if (config.open.stopBits !== undefined && ![1, 2].includes(config.open.stopBits)) throw new RangeError('Invalid stopBits');
  if (config.open.parity !== undefined && !['none', 'even', 'odd'].includes(config.open.parity)) throw new RangeError('Invalid parity');
  if (config.open.flowControl !== undefined && !['none', 'hardware'].includes(config.open.flowControl)) throw new RangeError('Invalid flowControl');
}
