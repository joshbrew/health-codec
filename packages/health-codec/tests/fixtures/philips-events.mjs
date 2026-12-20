import { readFileSync } from "node:fs";
export const eventVectors = JSON.parse(
  readFileSync(
    new URL("./philips-events-reference.json", import.meta.url),
    "utf8",
  ),
).vectors;
export const eventBytes = (name) =>
  Uint8Array.from(Buffer.from(eventVectors[name].hex, "hex"));
