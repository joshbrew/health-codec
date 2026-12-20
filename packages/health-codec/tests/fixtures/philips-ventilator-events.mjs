import { readFileSync } from "node:fs";
export const ventilatorEventReference = JSON.parse(
  readFileSync(
    new URL("./philips-ventilator-events-reference.json", import.meta.url),
    "utf8",
  ),
);
export const ventilatorEventVectors = ventilatorEventReference.vectors;
export const ventilatorEventBytes = (name) =>
  Uint8Array.from(Buffer.from(ventilatorEventVectors[name].hex, "hex"));
export const ventilatorIntervalWords = (fv) =>
  new Uint8Array(
    readFileSync(
      new URL(`./philips-ventilator-interval-words-${fv}.bin`, import.meta.url),
    ),
  );
export const ventilatorIntervalScalars = (fv) =>
  new Uint8Array(
    readFileSync(
      new URL(
        `./philips-ventilator-interval-scalars-${fv}.bin`,
        import.meta.url,
      ),
    ),
  );
export const ventilatorEventScalars = () =>
  new Uint8Array(
    readFileSync(
      new URL("./philips-ventilator-event-scalars.bin", import.meta.url),
    ),
  );
