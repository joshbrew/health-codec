/** Exact wire representation accompanies JSON-safe interpreted values. */
export interface Decimal16 {
  readonly raw: number;
  readonly value: number | null;
  readonly status: 'valid' | 'nan' | 'not-at-resolution' | 'positive-infinity' | 'negative-infinity' | 'reserved';
}
export interface Quantity {
  readonly raw: number;
  readonly value: number | null;
  readonly unit: string;
  readonly status: 'valid' | 'unavailable';
}
export interface DeviceDateTime {
  /** Device wall-clock components. Zero year/month/day means unknown; no timezone is supplied. */
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hours: number;
  readonly minutes: number;
  readonly seconds: number;
  readonly clock: 'device-local-unspecified';
}
export interface StandardMeasurement {
  readonly kind: string;
  readonly flags: number;
  /** Host Unix-ms receipt time, never substituted for device acquisition time. */
  readonly receivedTimeMs: number;
}

const specialDecimals: Partial<Record<number, Decimal16['status']>> = { 0x7ff: 'nan', 0x800: 'not-at-resolution', 0x7fe: 'positive-infinity', 0x802: 'negative-infinity', 0x801: 'reserved' };
export function decodeSfloat16(raw: number): Decimal16 {
  if (!Number.isInteger(raw) || raw < 0 || raw > 65535) throw new RangeError('SFLOAT requires an unsigned 16-bit word');
  const mantissa = raw & 0xfff;
  const status = specialDecimals[mantissa];
  if (status) return { raw, value: null, status };
  const exponent = raw >> 12;
  return { raw, value: (mantissa & 0x800 ? mantissa - 4096 : mantissa) * 10 ** (exponent & 8 ? exponent - 16 : exponent), status: 'valid' };
}

/** A GATT attribute cannot exceed 512 octets. No input buffer is retained. */
export class Reader {
  offset = 0;
  constructor(readonly data: DataView) {
    if (!(data instanceof DataView) || data.byteLength > 512) throw new RangeError('Expected a GATT DataView of at most 512 bytes');
  }
  take(bytes: number) { const at = this.offset; if (at + bytes > this.data.byteLength) throw new RangeError('Truncated standard BLE packet'); this.offset += bytes; return at; }
  u8() { return this.data.getUint8(this.take(1)); }
  u16() { return this.data.getUint16(this.take(2), true); }
  i16() { return this.data.getInt16(this.take(2), true); }
  u24() { const at = this.take(3); return this.data.getUint16(at, true) + this.data.getUint8(at + 2) * 65536; }
  u32() { return this.data.getUint32(this.take(4), true); }
  sf() { return decodeSfloat16(this.u16()); }
  end() { if (this.offset !== this.data.byteLength) throw new RangeError('Unexpected trailing standard BLE data'); }
  date(): DeviceDateTime {
    const year = this.u16(), month = this.u8(), day = this.u8(), hours = this.u8(), minutes = this.u8(), seconds = this.u8();
    if (year !== 0 && (year < 1582 || year > 9999) || month > 12 || day > 31 || hours > 23 || minutes > 59 || seconds > 59) throw new RangeError('Invalid device calendar components');
    if (month && day) {
      const leap = !year || year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
      const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      if (day > days[month - 1]) throw new RangeError('Invalid device calendar date');
    }
    return { year, month, day, hours, minutes, seconds, clock: 'device-local-unspecified' };
  }
}
export function receipt(value: number) { if (!Number.isFinite(value)) throw new RangeError('Invalid host receipt time'); return value; }
export function flagsKnown(flags: number, mask: number) { if (flags & ~mask) throw new RangeError('Unsupported standard BLE flags; select an appropriate codec revision'); }
export function quantity(raw: number, scale: number, unit: string, unavailable?: number): Quantity {
  return { raw, value: raw === unavailable ? null : raw * scale, unit, status: raw === unavailable ? 'unavailable' : 'valid' };
}
