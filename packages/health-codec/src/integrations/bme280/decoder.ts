import type { EnvironmentPacket } from '../../local/devices/models.js';
import { arrays, bytes, packet, view, type DecoderSettings, type DeviceBytes, type DevicePacket } from '../../local/devices/types.js';

export function decodeEnvironment(input: DeviceBytes, settings?: DecoderSettings): EnvironmentPacket[];

export function decodeEnvironment(input: DeviceBytes, settings: DecoderSettings = {}): DevicePacket[] {
  if (![50, 74].includes(input.byteLength)) throw new RangeError('Custom BMP280/BME280 packet must be 50 or 74 bytes');
  const humidity = input.byteLength === 74, v = view(input), fields = humidity ? ['temperature', 'pressure', 'humidity'] : ['temperature', 'pressure'];
  const raw = arrays(fields.flatMap(k => [`${k}Integer`, `${k}Fraction`]), 3);
  for (let s = 0; s < 3; s++) for (let f = 0; f < fields.length; f++) {
    raw[`${fields[f]}Integer`][s] = v.getInt32(2 + (s * fields.length + f) * 8, true);
    raw[`${fields[f]}Fraction`][s] = v.getInt32(6 + (s * fields.length + f) * 8, true);
  }
  const result = packet(input, humidity ? 'bme280-firmware' : 'bmp280-firmware', raw, { header: bytes(input).slice(0, 2), conversion: 'integer-fraction-pairs' });
  if (settings.environmentDecimals) {
    const spec = settings.environmentDecimals;
    if (!Number.isFinite(spec.pressureIntegerFactor)) throw new RangeError('pressureIntegerFactor must be finite');
    for (const key of fields) {
      const digits = spec[key as 'temperature' | 'pressure' | 'humidity'];
      if (!Number.isInteger(digits) || digits < 0 || digits > 9) throw new RangeError('Decimal widths must be 0..9');
      const values = new Float64Array(3);
      for (let s = 0; s < 3; s++) values[s] = raw[`${key}Integer`][s] * (key === 'pressure' ? spec.pressureIntegerFactor : 1) + raw[`${key}Fraction`][s] / 10 ** digits;
      result.samples![key] = values; result.units![key] = key === 'temperature' ? 'degC' : key === 'pressure' ? 'hPa' : '%';
    }
    result.metadata.conversion = { ...spec };
  }
  return [result];
}
