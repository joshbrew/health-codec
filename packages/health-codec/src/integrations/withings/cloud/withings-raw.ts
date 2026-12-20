import { CloudError, parseCloudJson } from '../../../cloud/helpers.js';
import type { Json } from '../../../cloud/types.js';

export interface WithingsRawChannels {
  readonly formatVersion: 2;
  readonly deviceId: string;
  readonly sensorName: string;
  readonly firmwareVersion: number;
  readonly sensorType: 1 | 2;
  /** Vendor nominal rate only. Integer-second timestamps do not establish uniform sample timing. */
  readonly nominalSampleRateHz: 24.824;
  readonly ids: readonly string[];
  readonly timestampSeconds: Float64Array;
  readonly channels: Readonly<Record<string, { readonly values: Float64Array; readonly unit: 'count' | 'g' | 'uA' }>>;
  readonly auxiliary: Readonly<Record<string, Json>>;
}
type Obj = { [key: string]: Json };
const obj = (value: unknown): Obj => { if (!value || typeof value !== 'object' || Array.isArray(value)) throw new CloudError('protocol'); return value as Obj; };
function numbers(value: unknown, count?: number): Float64Array {
  if (!Array.isArray(value) || value.length > 16384 || count !== undefined && value.length !== count || value.some(sample => typeof sample !== 'number' || !Number.isFinite(sample))) throw new CloudError('protocol');
  return Float64Array.from(value);
}
/** Decode only the documented format-2 JSON packet. Ingestion retains all other formats untouched. */
export function decodeWithingsRawPacket(packet: Json, options: { readonly units?: 'native' | 'physical' } = {}): WithingsRawChannels {
  const raw = obj(packet), units = options.units ?? 'native';
  if (raw.format_version !== 2 || ![1,2].includes(raw.type as number) || !['native','physical'].includes(units) || typeof raw.hash_deviceid !== 'string' || typeof raw.sensor_name !== 'string' || !Number.isSafeInteger(raw.firmware_version)) throw new CloudError('protocol');
  if (units === 'physical' && raw.sensor_name !== (raw.type === 1 ? 'ADXL362_RAW' : 'MAX8614X_PPG_AGC')) throw new CloudError('protocol');
  // The documented wire schema allows data as a JSON string as well as an object.
  let parsed: Json = raw.data;
  if (typeof parsed === 'string') {
    if (parsed.length > 1048576) throw new CloudError('capacity');
    try {
      parsed = parseCloudJson(parsed, 'lossless-integers') as Json;
    } catch { throw new CloudError('protocol'); }
  }
  const data = obj(parsed), timestamps = numbers(data.timestamp), count = timestamps.length;
  if (!count || timestamps.some(value => value < 0 || value > 8640000000000) || !Array.isArray(data.id) || data.id.length !== count) throw new CloudError('protocol');
  const ids = data.id.map(value => {
    if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) return String(value);
    if (typeof value === 'string' && /^[0-9]{1,128}$/.test(value)) return value;
    throw new CloudError('protocol');
  });
  const names = raw.type === 1 ? ['acc_x','acc_y','acc_z'] : ['ppg_green','ppg_ir','ppg_red'];
  const channels: Record<string, { values: Float64Array; unit: 'count' | 'g' | 'uA' }> = Object.create(null), auxiliary: Record<string, Json> = Object.create(null);
  for (const name of names) {
    const values = numbers(data[name], count);
    if (values.some(value => !Number.isSafeInteger(value))) throw new CloudError('protocol');
    let unit: 'count' | 'g' | 'uA' = 'count';
    if (units === 'physical' && raw.type === 1) { for (let index = 0; index < count; index++) values[index] *= .002; unit = 'g'; }
    if (units === 'physical' && raw.type === 2) {
      const color = name.slice(4), gain = numbers(data[`agc_${color}_adc_range`], count);
      for (let index = 0; index < count; index++) {
        if (!Number.isInteger(gain[index]) || gain[index] < 0 || gain[index] > 31 || values[index] < 0 || values[index] >= 524288) throw new CloudError('protocol');
        values[index] *= 2 ** gain[index] * .0000078125;
      }
      unit = 'uA';
    }
    channels[name] = { values, unit };
  }
  for (const [name, value] of Object.entries(data)) if (!['id','timestamp',...names].includes(name)) auxiliary[name] = value;
  return { formatVersion: 2, deviceId: raw.hash_deviceid, sensorName: raw.sensor_name, firmwareVersion: raw.firmware_version as number, sensorType: raw.type as 1 | 2, nominalSampleRateHz: 24.824, ids, timestampSeconds: timestamps, channels, auxiliary };
}
