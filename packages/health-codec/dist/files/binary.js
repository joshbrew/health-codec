// src/files/binary.ts
var HealthImportError = class extends Error {
  constructor(code, offset = 0) {
    super(`Health file import failed: ${code} at ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "HealthImportError";
  }
  code;
  offset;
};
function importInteger(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new HealthImportError("input");
  return n;
}
function checkImportAbort(signal) {
  if (signal?.aborted) throw new HealthImportError("aborted");
}
function utf8Length(text) {
  let length = 0;
  for (const c of text) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length;
}
function binaryFile(input) {
  if (input instanceof Uint8Array) {
    if (typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer) throw new HealthImportError("input");
    const bytes = new Uint8Array(input);
    return { size: bytes.length, async read(offset, length, signal) {
      checkImportAbort(signal);
      importInteger(offset, 0, bytes.length);
      importInteger(length, 0, bytes.length - offset);
      return bytes.slice(offset, offset + length);
    } };
  }
  if (typeof Blob !== "undefined" && input instanceof Blob) return { size: input.size, async read(offset, length, signal) {
    checkImportAbort(signal);
    importInteger(offset, 0, input.size);
    importInteger(length, 0, input.size - offset);
    const bytes = new Uint8Array(await input.slice(offset, offset + length).arrayBuffer());
    checkImportAbort(signal);
    return bytes;
  } };
  throw new HealthImportError("input");
}
async function fileBytes(source, offset, length, signal) {
  checkImportAbort(signal);
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) || offset < 0 || length < 0 || offset + length > source.size) throw new HealthImportError("truncated", offset);
  const bytes = await source.read(offset, length, signal);
  checkImportAbort(signal);
  if (!(bytes instanceof Uint8Array) || bytes.length !== length || typeof SharedArrayBuffer !== "undefined" && bytes.buffer instanceof SharedArrayBuffer) throw new HealthImportError("truncated", offset);
  return bytes;
}
function utf8(bytes, offset = 0) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new HealthImportError("format", offset);
  }
}
export {
  HealthImportError,
  binaryFile,
  checkImportAbort,
  fileBytes,
  importInteger,
  utf8,
  utf8Length
};
