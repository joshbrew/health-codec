import {readAvro, type AvroReadOptions, type AvroEvent} from '../../files/avro.js';
import type {BinaryFileSource} from '../../files/binary.js';
import {EmpaticaError, type EmbracePlusRecord, type EmbracePlusRawData, type EmbracePlusSensor} from './models.js';
export type EmbracePlusAvroHeader = Extract<AvroEvent,{type:'header'}>;
export interface EmbracePlusBlock extends Omit<Extract<AvroEvent,{type:'block'}>,'records'> {readonly records: readonly EmbracePlusRecord[]; readonly header: EmbracePlusAvroHeader;}
const object = (v:unknown): v is Record<string,unknown> => !!v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Uint8Array);
const fail = ():never => {throw new EmpaticaError('format');};
function numbers(v:unknown, integer = false): asserts v is number[] {
  if (!Array.isArray(v) || v.some(x => typeof x !== 'number' || integer && (!Number.isInteger(x) || x < -2147483648 || x > 2147483647))) fail();
}
/** Validate the published sensor subtree; all schema-specific metadata/extensions remain exactly as decoded. */
export function validateEmbracePlusRecord(value: unknown): asserts value is EmbracePlusRecord {
  if (!object(value) || !object(value.rawData)) fail(); const raw = (value as Record<string,unknown>).rawData as Record<string,unknown>;
  for (const key of ['accelerometer','gyroscope','temperature','eda','bvp','steps']) {
    const sensor = raw[key]; if (sensor === undefined || sensor === null) continue; if (!object(sensor)) fail();
    const s = sensor as Record<string,unknown>;
    if (typeof s.timestampStart !== 'bigint' || s.timestampStart < 0n || typeof s.samplingFrequency !== 'number' || !Number.isFinite(s.samplingFrequency) || s.samplingFrequency < 0) fail();
    let size:number;
    if (key === 'accelerometer' || key === 'gyroscope') {
      numbers(s.x,true); numbers(s.y,true); numbers(s.z,true); if (s.x.length !== s.y.length || s.y.length !== s.z.length || !object(s.imuParams)) fail(); size = s.x.length;
      const p = s.imuParams as Record<string,unknown>;
      if (['physicalMin','physicalMax','digitalMin','digitalMax'].some(k => !Number.isInteger(p[k]) || (p[k] as number) < -2147483648 || (p[k] as number) > 2147483647)) fail();
    } else {numbers(s.values,key === 'steps'); size = s.values.length;}
    if (size && s.samplingFrequency === 0) fail();
  }
  for (const [key,field] of [['tags','tagsTimeMicros'],['systolicPeaks','peaksTimeNanos']]) {
    const sensor = raw[key]; if (sensor === undefined || sensor === null) continue;
    if (!object(sensor) || !Array.isArray(sensor[field]) || (sensor[field] as unknown[]).some(x => typeof x !== 'bigint' || x < 0n)) fail();
  }
}
/** Self-contained Avro files, validated one block at a time. Header/schema and encoded blocks accompany every native record.
 * Raw array timestamps are UTC microseconds, tags UTC microseconds, peak positions UTC nanoseconds; no Number conversion.
 * Study/participant ownership must be authorized by the host before supplying a file. No entitlement is inferred from file contents. */
export async function* readEmbracePlus(input: Uint8Array | Blob | BinaryFileSource, options: AvroReadOptions = {}): AsyncGenerator<EmbracePlusBlock> {
  let header: EmbracePlusAvroHeader | undefined;
  for await (const event of readAvro(input,options)) {
    if (event.type === 'header') {header = event; continue;}
    if (!header) fail(); for (const record of event.records) validateEmbracePlusRecord(record);
    yield {...event,records:event.records as unknown as readonly EmbracePlusRecord[],header:header!};
  }
}
/** Exact sensor selection, without cloning arrays, merging clocks or treating empty data as successful acquisition. */
export function embracePlusSensors<K extends EmbracePlusSensor>(block: EmbracePlusBlock, sensor: K): readonly NonNullable<EmbracePlusRawData[K]>[] {
  return block.records.flatMap(record => record.rawData[sensor] == null ? [] : [record.rawData[sensor]!]);
}
