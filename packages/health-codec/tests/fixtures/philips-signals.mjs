import { readFileSync } from "node:fs";
export const signalVectors = JSON.parse(
  readFileSync(
    new URL("./philips-signals-reference.json", import.meta.url),
    "utf8",
  ),
).vectors;
export const signalBytes = (name) =>
  Uint8Array.from(Buffer.from(signalVectors[name].hex, "hex"));
export const signalMaximum = () =>
  new Uint8Array(
    readFileSync(new URL("./philips-signals-max.bin", import.meta.url)),
  );
