/** Random-access input. Implementations must return exactly the requested owned bytes or fail. No filesystem paths are accepted by browser parsers. */
export interface BinaryFileSource {
  readonly size: number;
  read(offset: number, length: number, signal?: AbortSignal): Promise<Uint8Array>;
}
export type ImportErrorCode = 'input' | 'format' | 'capacity' | 'truncated' | 'unsupported' | 'aborted' | 'deadline' | 'worker';
/** Diagnostics deliberately contain no source text, participant names, paths or sensor data. */
export class HealthImportError extends Error {
  constructor(readonly code: ImportErrorCode, readonly offset = 0) {
    super(`Health file import failed: ${code} at ${offset}`); this.name = 'HealthImportError';
  }
}
export function importInteger(n: number, min: number, max: number): number {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new HealthImportError('input'); return n;
}
export function checkImportAbort(signal?: AbortSignal): void { if (signal?.aborted) throw new HealthImportError('aborted'); }
export function utf8Length(text: string): number {
  let length = 0;
  for (const c of text) {const n = c.codePointAt(0)!; if (n >= 0xd800 && n <= 0xdfff) throw new HealthImportError('format'); length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;}
  return length;
}
/** Uint8Array input is snapshotted once; Blob input is read in bounded ranges without loading the whole recording. */
export function binaryFile(input: Uint8Array | Blob): BinaryFileSource {
  if (input instanceof Uint8Array) {
    if (typeof SharedArrayBuffer !== 'undefined' && input.buffer instanceof SharedArrayBuffer) throw new HealthImportError('input');
    const bytes = new Uint8Array(input);
    return {size: bytes.length, async read(offset, length, signal) { checkImportAbort(signal); importInteger(offset, 0, bytes.length); importInteger(length, 0, bytes.length - offset); return bytes.slice(offset, offset + length); }};
  }
  if (typeof Blob !== 'undefined' && input instanceof Blob) return {size: input.size, async read(offset, length, signal) {
    checkImportAbort(signal); importInteger(offset, 0, input.size); importInteger(length, 0, input.size - offset);
    const bytes = new Uint8Array(await input.slice(offset, offset + length).arrayBuffer()); checkImportAbort(signal); return bytes;
  }};
  throw new HealthImportError('input');
}
export async function fileBytes(source: BinaryFileSource, offset: number, length: number, signal?: AbortSignal): Promise<Uint8Array> {
  checkImportAbort(signal);
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) || offset < 0 || length < 0 || offset + length > source.size) throw new HealthImportError('truncated', offset);
  const bytes = await source.read(offset, length, signal); checkImportAbort(signal);
  if (!(bytes instanceof Uint8Array) || bytes.length !== length || typeof SharedArrayBuffer !== 'undefined' && bytes.buffer instanceof SharedArrayBuffer) throw new HealthImportError('truncated', offset);
  return bytes;
}
export function utf8(bytes: Uint8Array, offset = 0): string {
  try { return new TextDecoder('utf-8', {fatal: true}).decode(bytes); } catch { throw new HealthImportError('format', offset); }
}
