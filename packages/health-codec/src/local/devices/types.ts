export type DeviceBytes = Uint8Array | DataView;
export interface DevicePacket {
  kind: 'samples' | 'status' | 'log' | 'unknown';
  stream: string;
  /** Native counts unless the unit explicitly says otherwise. No synthesized wall-clock sample times. */
  samples?: Record<string, Float64Array>;
  units?: Record<string, string>;
  counter?: number;
  deviceTime?: { value: number; unit: 'firmware-native' | 'ms' };
  nominalSampleRateHz?: number;
  metadata: Record<string, unknown>;
  /** Owned copy; preserves undocumented bytes, status fields and original calibration inputs. */
  raw: Uint8Array;
  text?: string;
}
export interface DeviceDecoder {
  decode(input: DeviceBytes): DevicePacket[];
  reset(): void;
}
export interface DecoderSettings {
  /** Legacy HEG/Statechanger BLE delivers one complete text record per notification.
   * Choose line explicitly for firmware that fragments CRLF/LF records across notifications. */
  textFraming?: 'notification' | 'line';
  singleEnded?: boolean;
  max3010xLayout?: 'red-ir' | 'legacy-alternating-pairs';
  adcBits?: 18 | 19 | 24;
  cognixionSigned?: boolean;
  /** Custom firmware decimal fields are ambiguous without their declared widths. */
  environmentDecimals?: { temperature: number; pressure: number; humidity: number; pressureIntegerFactor: number };
  /** Current Ganglion firmware sends absolute MSBs; older firmware uses reference + deltas. Required. */
  ganglionMode?: 'msb-absolute' | 'legacy-delta';
  ganglionAux?: 'accelerometer' | 'user';
}
export function bytes(input: DeviceBytes): Uint8Array { return new Uint8Array(input.buffer, input.byteOffset, input.byteLength); }
export function view(input: DeviceBytes): DataView { return new DataView(input.buffer, input.byteOffset, input.byteLength); }
export function exact(input: DeviceBytes, size: number): DataView { if (input.byteLength !== size) throw new RangeError(`Expected ${size} bytes, received ${input.byteLength}`); return view(input); }
export function int24(v: DataView, at: number): number { const n = v.getUint8(at) * 65536 + v.getUint16(at + 1); return n >= 8388608 ? n - 16777216 : n; }
export function uint24(v: DataView, at: number): number { return v.getUint8(at) * 65536 + v.getUint16(at + 1); }
export function packet(input: DeviceBytes, stream: string, samples?: Record<string, Float64Array>, metadata: Record<string, unknown> = {}): DevicePacket {
  return { kind: samples ? 'samples' : 'status', stream, samples, units: samples ? Object.fromEntries(Object.keys(samples).map(k => [k, 'count'])) : undefined, metadata, raw: bytes(input).slice() };
}
export function arrays(keys: readonly string[], length: number): Record<string, Float64Array> { const data = new Float64Array(keys.length * length); return Object.fromEntries(keys.map((k, i) => [k, data.subarray(i * length, (i + 1) * length)])); }
export function stateless(decode: (input: DeviceBytes) => DevicePacket[]): DeviceDecoder { return { decode, reset() {} }; }
