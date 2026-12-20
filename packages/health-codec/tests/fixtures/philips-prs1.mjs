import { readFileSync } from "node:fs";
export const prs1Source = {
  targetUserId: "synthetic-owner",
  connectionId: "selected-philips-file",
  deviceId: "host-selected-pap",
  transport: "file",
};
export const prs1Vectors = JSON.parse(
  readFileSync(
    new URL("./philips-prs1-reference.json", import.meta.url),
    "utf8",
  ),
).vectors;
export const prs1Bytes = (name) =>
  Uint8Array.from(Buffer.from(prs1Vectors[name].hex, "hex"));
export const prs1Boundary = (name) =>
  new Uint8Array(
    readFileSync(new URL("./philips-prs1-" + name + ".bin", import.meta.url)),
  );
export function joinPrs1(...chunks) {
  const bytes = new Uint8Array(chunks.reduce((n, b) => n + b.length, 0));
  let p = 0;
  for (const b of chunks) {
    bytes.set(b, p);
    p += b.length;
  }
  return bytes;
}
export function prs1HeaderEdit(bytes, at, value) {
  const out = bytes.slice();
  out[at] = value;
  const headerBytes =
    out[3] === 0
      ? out[0] === 2
        ? 16
        : 17 + out[15] * 2
      : 21 + out[18] * (out[0] === 2 ? 3 : 4);
  let sum = 0;
  for (let i = 0; i < headerBytes - 1; i++) sum = (sum + out[i]) & 255;
  out[headerBytes - 1] = sum;
  return out;
}
