import { readFileSync } from "node:fs";
export const fixedReportVectors = JSON.parse(
  readFileSync(
    new URL("./philips-fixed-reports-reference.json", import.meta.url),
    "utf8",
  ),
).vectors;
export const fixedReportBytes = (name) =>
  Uint8Array.from(Buffer.from(fixedReportVectors[name].hex, "hex"));
export const fixedHumidity = () =>
  new Uint8Array(
    readFileSync(new URL("./philips-fixed-humidity.bin", import.meta.url)),
  );
export const fixedHumidityTruth = () =>
  new Uint8Array(
    readFileSync(
      new URL("./philips-fixed-humidity-reference.bin", import.meta.url),
    ),
  );
