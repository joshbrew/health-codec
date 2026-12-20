/** SDK doaj.doab.doah:Java signed byte promoted to char,not UTF8/Latin1 or trimmed text. Callers retain raw bytes and apply only their own source trim policy. */
export function viatomSdkSignedByteText(bytes: Uint8Array): string {
  return Array.from(bytes, (n) =>
    String.fromCharCode(n < 128 ? n : n + 65280),
  ).join("");
}
