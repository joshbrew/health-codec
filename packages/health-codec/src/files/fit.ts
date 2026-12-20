/** Independent FIT wire reader. No vendor SDK, generated profile, transport or uploads. */
export type FitValue = number | bigint | string | Uint8Array | null | readonly (number | bigint | null)[];
export interface FitFieldDefinition { readonly number: number; readonly size: number; readonly baseType: number }
export interface FitDeveloperDefinition { readonly number: number; readonly size: number; readonly developerIndex: number }
export interface FitField extends FitFieldDefinition {
  readonly raw: Uint8Array;
  readonly value: FitValue;
  readonly encoding: 'typed' | 'unknown' | 'invalid-utf8';
}
export interface FitDeveloperField extends FitDeveloperDefinition {
  readonly raw: Uint8Array;
  readonly decoded?: FitField;
  /** Original field_description values keyed by field number. No inferred scale/units. */
  readonly description?: Readonly<Record<number, FitValue>>;
}
interface FitLocation { readonly fileIndex: number; readonly offset: number }
export interface FitHeader extends FitLocation {
  readonly kind: 'header'; readonly headerSize: number; readonly protocolVersion: number;
  readonly profileVersion: number; readonly dataSize: number; readonly raw: Uint8Array;
  readonly headerCrc: 'absent' | 'omitted' | 'valid';
}
export interface FitDefinition extends FitLocation {
  readonly kind: 'definition'; readonly localMessage: number; readonly globalMessage: number;
  readonly littleEndian: boolean; readonly fields: readonly FitFieldDefinition[];
  readonly developerFields: readonly FitDeveloperDefinition[]; readonly raw: Uint8Array;
}
export interface FitMessage extends FitLocation {
  readonly kind: 'message'; readonly localMessage: number; readonly globalMessage: number;
  readonly headerByte: number; readonly fields: readonly FitField[];
  readonly developerFields: readonly FitDeveloperField[];
  /** FIT epoch seconds. Never interpreted as milliseconds or local time. */
  readonly timestamp?: number; readonly timestampSource?: 'field' | 'compressed';
}
export interface FitEnd extends FitLocation { readonly kind: 'end'; readonly crc: number; readonly records: number }
export type FitEvent = FitHeader | FitDefinition | FitMessage | FitEnd;
export interface FitReadOptions {
  /** Total input snapshot budget, default 16 MiB. */
  maxBytes?: number;
  /** Definition plus data messages across all chained files, default 250,000. */
  maxRecords?: number;
  /** Default 32. Each file has independent definitions, developer metadata and clock state. */
  maxFiles?: number;
  /** Unique developer field descriptions per chained file, default 1,024. */
  maxDeveloperFields?: number;
  signal?: AbortSignal;
}
export class FitError extends Error {
  constructor(readonly code: 'input' | 'limit' | 'header' | 'crc' | 'truncated' | 'definition' | 'timestamp' | 'aborted', readonly offset: number) {
    super(`FIT ${code} at byte ${offset}`); this.name = 'FitError';
  }
}
const widths = [1, 1, 1, 2, 2, 4, 4, 1, 4, 8, 1, 2, 4, 1, 8, 8, 8];
const baseIds = [0, 1, 2, 0x83, 0x84, 0x85, 0x86, 7, 0x88, 0x89, 10, 0x8b, 0x8c, 13, 0x8e, 0x8f, 0x90];
const crcTable = Uint16Array.from({ length: 256 }, (_, n) => {
  for (let bit = 0; bit < 8; bit++) n = (n >>> 1) ^ ((n & 1) ? 0xa001 : 0);
  return n;
});
/** CRC-16/ARC (FIT), initial zero; operates on the supplied view only. */
export function fitCrc(bytes: Uint8Array): number {
  let crc = 0;
  for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
  return crc;
}
function positive(value: number | undefined, fallback: number): number {
  const n = value ?? fallback;
  if (!Number.isSafeInteger(n) || n < 1) throw new FitError('input', 0);
  return n;
}
function decode(raw: Uint8Array, field: FitFieldDefinition, le: boolean, offset: number): FitField {
  const type = field.baseType & 31, width = widths[type];
  if (baseIds[type] !== field.baseType || !width) return { ...field, raw, value: raw, encoding: 'unknown' };
  if (raw.length % width) throw new FitError('definition', offset);
  if (type === 7) {
    const end = raw.indexOf(0), text = raw.subarray(0, end < 0 ? raw.length : end);
    try { return { ...field, raw, value: text.length ? new TextDecoder('utf-8', { fatal: true }).decode(text) : null, encoding: 'typed' }; }
    catch { return { ...field, raw, value: null, encoding: 'invalid-utf8' }; }
  }
  if (type === 13) return { ...field, raw, value: raw.every(b => b === 255) ? null : raw, encoding: 'typed' };
  const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const values: (number | bigint | null)[] = [];
  for (let i = 0; i < raw.length; i += width) {
    let value: number | bigint, invalid: number | bigint;
    switch (type) {
      case 1: value = d.getInt8(i); invalid = 127; break;
      case 3: value = d.getInt16(i, le); invalid = 32767; break;
      case 4: case 11: value = d.getUint16(i, le); invalid = type === 11 ? 0 : 65535; break;
      case 5: value = d.getInt32(i, le); invalid = 2147483647; break;
      case 6: case 12: value = d.getUint32(i, le); invalid = type === 12 ? 0 : 4294967295; break;
      case 8: value = d.getUint32(i, le) === 0xffffffff ? NaN : d.getFloat32(i, le); invalid = NaN; break;
      case 9: value = d.getBigUint64(i, le) === 0xffffffffffffffffn ? NaN : d.getFloat64(i, le); invalid = NaN; break;
      case 14: value = d.getBigInt64(i, le); invalid = 0x7fffffffffffffffn; break;
      case 15: case 16: value = d.getBigUint64(i, le); invalid = type === 16 ? 0n : 0xffffffffffffffffn; break;
      default: value = d.getUint8(i); invalid = type === 10 ? 0 : 255;
    }
    // Float invalid sentinel alone becomes null; other IEEE NaN/Infinity payloads survive with raw bits.
    const floatInvalid = type === 8 ? d.getUint32(i, le) === 0xffffffff : type === 9 && d.getBigUint64(i, le) === 0xffffffffffffffffn;
    values.push(floatInvalid || value === invalid ? null : value);
  }
  return { ...field, raw, value: values.length === 1 ? values[0] : values, encoding: 'typed' };
}
interface Envelope { offset: number; end: number; headerSize: number; headerCrc: FitHeader['headerCrc'] }
/**
 * Snapshot at call time, validate every chained header/CRC before returning an iterator.
 * Record validation is lazy: commit imported records only after exhausting the iterator.
 * Memory stays bounded when the consumer does not retain every event. Run large imports in a worker.
 */
export function readFit(input: Uint8Array, options: FitReadOptions = {}): IterableIterator<FitEvent> {
  const maxBytes = positive(options.maxBytes, 16 * 1024 * 1024);
  const maxRecords = positive(options.maxRecords, 250_000), maxFiles = positive(options.maxFiles, 32);
  const maxDeveloperFields = positive(options.maxDeveloperFields, 1024);
  const signal = options.signal;
  const aborted = (offset: number) => { if (signal?.aborted) throw new FitError('aborted', offset); };
  aborted(0);
  if (!(input instanceof Uint8Array) || (typeof SharedArrayBuffer !== 'undefined' && input.buffer instanceof SharedArrayBuffer) || input.length === 0) throw new FitError('input', 0);
  if (input.length > maxBytes) throw new FitError('limit', 0);
  const bytes = new Uint8Array(input), view = new DataView(bytes.buffer);
  const envelopes: Envelope[] = [];
  for (let start = 0; start < bytes.length;) {
    aborted(start);
    if (envelopes.length >= maxFiles) throw new FitError('limit', start);
    if (start + 12 > bytes.length) throw new FitError('truncated', start);
    const size = bytes[start], major = bytes[start + 1] >>> 4;
    if ((size !== 12 && size < 14) || (major !== 1 && major !== 2) ||
      bytes[start + 8] !== 46 || bytes[start + 9] !== 70 || bytes[start + 10] !== 73 || bytes[start + 11] !== 84) throw new FitError('header', start);
    const end = start + size + view.getUint32(start + 4, true);
    if (end + 2 > bytes.length) throw new FitError('truncated', start);
    let headerCrc: FitHeader['headerCrc'] = 'absent';
    if (size >= 14) {
      const stored = view.getUint16(start + size - 2, true);
      if (stored !== 0 && fitCrc(bytes.subarray(start, start + size - 2)) !== stored) throw new FitError('crc', start);
      headerCrc = stored === 0 ? 'omitted' : 'valid';
    }
    if (fitCrc(bytes.subarray(start, end)) !== view.getUint16(end, true)) throw new FitError('crc', end);
    envelopes.push({ offset: start, end, headerSize: size, headerCrc }); start = end + 2;
  }
  function* records(): IterableIterator<FitEvent> {
    let totalRecords = 0;
    for (let fileIndex = 0; fileIndex < envelopes.length; fileIndex++) {
      const envelope = envelopes[fileIndex], start = envelope.offset;
      const defs = new Map<number, FitDefinition>();
      const descriptions = new Map<string, Readonly<Record<number, FitValue>>>();
      let timestamp: number | undefined, p = start + envelope.headerSize, count = 0;
      const need = (n: number) => { if (p + n > envelope.end) throw new FitError('truncated', p); };
      yield { kind: 'header', fileIndex, offset: start, headerSize: envelope.headerSize,
        protocolVersion: bytes[start + 1], profileVersion: view.getUint16(start + 2, true),
        dataSize: envelope.end - p, headerCrc: envelope.headerCrc, raw: bytes.slice(start, p) };
      while (p < envelope.end) {
        aborted(p);
        if (++totalRecords > maxRecords) throw new FitError('limit', p);
        count++;
        const offset = p, header = bytes[p++], compressed = !!(header & 128);
        const localMessage = compressed ? (header >>> 5) & 3 : header & 15;
        if (!compressed && ((header & 16) || (!(header & 64) && (header & 32)))) throw new FitError('definition', offset);
        if (!compressed && (header & 64)) {
          need(5);
          const reserved = bytes[p++], architecture = bytes[p++], le = architecture === 0;
          if (reserved !== 0 || architecture > 1) throw new FitError('definition', offset);
          const globalMessage = view.getUint16(p, le); p += 2;
          const fields: FitFieldDefinition[] = [], developerFields: FitDeveloperDefinition[] = [];
          const n = bytes[p++]; need(n * 3);
          const numbers = new Set<number>();
          for (let i = 0; i < n; i++) {
            const number = bytes[p++], size = bytes[p++], baseType = bytes[p++];
            if (number === 255 || size === 0 || numbers.has(number)) throw new FitError('definition', offset);
            const width = baseIds[baseType & 31] === baseType ? widths[baseType & 31] : undefined;
            if (width && size % width) throw new FitError('definition', offset);
            numbers.add(number); fields.push(Object.freeze({ number, size, baseType }));
          }
          if (header & 32) {
            need(1); const nd = bytes[p++]; need(nd * 3); const keys = new Set<string>();
            for (let i = 0; i < nd; i++) {
              const number = bytes[p++], size = bytes[p++], developerIndex = bytes[p++], key = `${developerIndex}:${number}`;
              if (number === 255 || developerIndex === 255 || size === 0 || keys.has(key)) throw new FitError('definition', offset);
              keys.add(key); developerFields.push(Object.freeze({ number, size, developerIndex }));
            }
          }
          const def: FitDefinition = Object.freeze({ kind: 'definition', fileIndex, offset, localMessage, globalMessage,
            littleEndian: le, fields: Object.freeze(fields), developerFields: Object.freeze(developerFields), raw: bytes.slice(offset, p) });
          defs.set(localMessage, def); yield def; continue;
        }
        const def = defs.get(localMessage);
        if (!def) throw new FitError('definition', offset);
        let source: FitMessage['timestampSource'];
        if (compressed) {
          if (timestamp === undefined) throw new FitError('timestamp', offset);
          const low = header & 31, previousLow = timestamp % 32;
          timestamp = timestamp - previousLow + low + (low < previousLow ? 32 : 0);
          if (timestamp >= 0xffffffff) throw new FitError('timestamp', offset);
          source = 'compressed';
        }
        const fields: FitField[] = [], developerFields: FitDeveloperField[] = [];
        for (const field of def.fields) {
          // A compressed header carries the common uint32 timestamp in place of its four wire bytes.
          if (compressed && field.number === 253) {
            if (field.size !== 4 || field.baseType !== 0x86) throw new FitError('timestamp', offset);
            continue;
          }
          need(field.size); const decoded = decode(bytes.slice(p, p + field.size), field, def.littleEndian, p); p += field.size;
          fields.push(decoded);
          if (!compressed && field.number === 253 && field.baseType === 0x86 && field.size === 4 && typeof decoded.value === 'number') {
            timestamp = decoded.value; source = 'field';
          }
        }
        for (const field of def.developerFields) {
          need(field.size); const raw = bytes.slice(p, p + field.size), description = descriptions.get(`${field.developerIndex}:${field.number}`);
          const baseType = description?.[2];
          const decoded = typeof baseType === 'number' ? decode(raw, { number: field.number, size: field.size, baseType }, def.littleEndian, p) : undefined;
          const descriptionCopy = description ? Object.fromEntries(Object.entries(description).map(([k, v]) => [k, v instanceof Uint8Array ? new Uint8Array(v) : Array.isArray(v) ? [...v] : v])) : undefined;
          developerFields.push({ ...field, raw, ...(decoded ? { decoded } : {}), ...(descriptionCopy ? { description: descriptionCopy } : {}) }); p += field.size;
        }
        // Snapshot metadata separately; consumer mutation of yielded arrays cannot change future decoding.
        if (def.globalMessage === 207) {
          const index = fields.find(field => field.number === 3)?.value;
          if (typeof index === 'number') for (const key of descriptions.keys()) if (key.startsWith(`${index}:`)) descriptions.delete(key);
        }
        if (def.globalMessage === 206) {
          const data: Record<number, FitValue> = Object.create(null);
          for (const field of fields) data[field.number] = field.value instanceof Uint8Array ? new Uint8Array(field.value) : Array.isArray(field.value) ? Object.freeze([...field.value]) : field.value;
          const index = data[0], number = data[1];
          if (typeof index === 'number' && typeof number === 'number' && Number.isInteger(index) && Number.isInteger(number) && index >= 0 && index < 255 && number >= 0 && number < 255) {
            const key = `${index}:${number}`;
            if (!descriptions.has(key) && descriptions.size >= maxDeveloperFields) throw new FitError('limit', offset);
            descriptions.set(key, Object.freeze(data));
          }
        }
        yield { kind: 'message', fileIndex, offset, localMessage, globalMessage: def.globalMessage, headerByte: header, fields, developerFields,
          ...(source ? { timestamp, timestampSource: source } : {}) };
      }
      aborted(p);
      yield { kind: 'end', fileIndex, offset: p, crc: view.getUint16(p, true), records: count };
    }
  }
  return records();
}
