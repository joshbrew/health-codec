import { readFileSync } from "node:fs";
export const asvEventReference = JSON.parse(
  readFileSync(
    new URL("./philips-asv-events-reference.json", import.meta.url),
    "utf8",
  ),
);
export const asvEventVectors = asvEventReference.vectors;
export const asvEventBytes = (name) =>
  Uint8Array.from(Buffer.from(asvEventVectors[name].hex, "hex"));
export const asvEventScalars = (fv) =>
  new Uint8Array(
    readFileSync(
      new URL(`./philips-asv-events-scalars-${fv}.bin`, import.meta.url),
    ),
  );
