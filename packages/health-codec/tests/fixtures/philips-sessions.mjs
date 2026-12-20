import { readFileSync } from "node:fs";
export const sessionVectors = JSON.parse(
  readFileSync(
    new URL("./philips-sessions-reference.json", import.meta.url),
    "utf8",
  ),
).vectors;
export const sessionBytes = (name) =>
  Uint8Array.from(Buffer.from(sessionVectors[name].hex, "hex"));
