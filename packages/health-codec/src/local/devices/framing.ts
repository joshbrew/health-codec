/** Fixed-capacity streaming parser. Packet lengths, not unescaped payload markers, delimit binary frames. */
export interface FrameSpec {
  header: readonly number[];
  maxFrameBytes: number;
  /** Undefined until enough prefix bytes are present; must return the complete wire length. */
  frameLength(prefix: Uint8Array): number | undefined;
  valid?(frame: Uint8Array): boolean;
  payload?(frame: Uint8Array): Uint8Array;
}
export function createBinaryFramer(spec: FrameSpec) {
  if (!Number.isInteger(spec.maxFrameBytes) || spec.maxFrameBytes < 1 || spec.maxFrameBytes > 65536 || !spec.header.length || spec.header.length > 8) throw new RangeError('Invalid framing limits');
  const buffer = new Uint8Array(spec.maxFrameBytes); let used = 0, discarded = 0;
  return {
    get bufferedBytes() { return used; },
    get discardedBytes() { return discarded; },
    reset() { used = discarded = 0; },
    push(chunk: Uint8Array, emit: (frame: Uint8Array) => void, onDiscard?: (bytes: Uint8Array) => void) {
      if (chunk.byteLength > 65536) throw new RangeError('Input chunk exceeds 64 KiB');
      const skipped = onDiscard ? new Uint8Array(Math.min(4096, chunk.length + used)) : undefined; let skippedCount = 0;
      const flush = () => { if (skipped && skippedCount) { onDiscard!(skipped.slice(0, skippedCount)); skippedCount = 0; } };
      const advance = () => { if (skipped) { skipped[skippedCount++] = buffer[0]; if (skippedCount === skipped.length) flush(); } buffer.copyWithin(0, 1, used); used--; discarded++; };
      for (const byte of chunk) {
        if (used === buffer.length) throw new RangeError('Framing buffer full');
        buffer[used++] = byte;
        while (used) {
          let match = true;
          for (let i = 0; i < Math.min(used, spec.header.length); i++) if (buffer[i] !== spec.header[i]) { match = false; break; }
          if (!match) { advance(); continue; }
          if (used < spec.header.length) break;
          const length = spec.frameLength(buffer.subarray(0, used));
          if (length === undefined) { if (used === buffer.length) throw new RangeError('Cannot determine packet length within framing limit'); break; }
          if (!Number.isInteger(length) || length < spec.header.length || length > buffer.length) { advance(); continue; }
          if (used < length) break;
          const frame = buffer.subarray(0, length);
          if (spec.valid && !spec.valid(frame)) { advance(); continue; }
          const output = (spec.payload ? spec.payload(frame) : frame).slice(); used = 0; flush(); emit(output); break;
        }
      }
      flush();
    },
    finish() { if (used) throw new RangeError(`Truncated binary frame: ${used} bytes remain`); }
  };
}
export function createLineFramer(maxBytes = 4096) {
  if (!Number.isInteger(maxBytes) || maxBytes < 1 || maxBytes > 65536) throw new RangeError('Invalid line limit');
  const buffer = new Uint8Array(maxBytes); let used = 0;
  return { get bufferedBytes() { return used; }, reset() { used = 0; },
    push(chunk: Uint8Array, emit: (line: Uint8Array) => void) {
      if (chunk.byteLength > 65536) throw new RangeError('Input chunk exceeds 64 KiB');
      for (const byte of chunk) {
        if (byte === 10) { const length = used && buffer[used - 1] === 13 ? used - 1 : used; const line = buffer.slice(0, length); used = 0; emit(line); }
        else { if (used === maxBytes) { used = 0; throw new RangeError('Device line exceeds limit'); } buffer[used++] = byte; }
      }
    },
    finish(emit: (line: Uint8Array) => void) { if (used) { const line = buffer.slice(0, used); used = 0; emit(line); } }
  };
}
export const cytonFraming: FrameSpec = { header: [0xa0], maxFrameBytes: 33, frameLength: () => 33, valid: p => (p[32] & 0xf0) === 0xc0 };
export function freeEegFraming(channels: 16 | 32 | 128): FrameSpec {
  const length = 1 + channels * 3 + 12;
  // Explicit legacy delimiter + fixed-size payload contract; no payload marker splitting.
  return { header: [0xc0, 0xa0], maxFrameBytes: length + 2, frameLength: () => length + 2, payload: p => p.subarray(2) };
}
export function nrfFraming(environment: 'bmp280' | 'bme280' = 'bmp280'): FrameSpec {
  const sizes: Record<number, number> = { 2: 225, 3: 225, 4: 243, 5: 195, 6: environment === 'bme280' ? 74 : 50 };
  return { header: [0xf0, 0xf0], maxFrameBytes: 260, frameLength: p => p.length < 4 ? undefined : sizes[p[2]] ? sizes[p[2]] + 4 : -1, payload: p => p.subarray(2) };
}
