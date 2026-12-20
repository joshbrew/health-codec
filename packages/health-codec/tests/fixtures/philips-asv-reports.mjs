import { readFileSync } from "node:fs";
export const asvReference = JSON.parse(
  readFileSync(
    new URL("./philips-asv-reports-reference.json", import.meta.url),
    "utf8",
  ),
);
export const asvVectors = asvReference.vectors;
export const asvBytes = (name) =>
  Uint8Array.from(Buffer.from(asvVectors[name].hex, "hex"));
export const asvScalars = (fv) =>
  new Uint8Array(
    readFileSync(new URL(`./philips-asv-scalars-${fv}.bin`, import.meta.url)),
  );
