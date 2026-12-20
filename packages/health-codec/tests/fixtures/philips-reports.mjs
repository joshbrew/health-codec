import { readFileSync } from "node:fs";
export const reportVectors = JSON.parse(
  readFileSync(
    new URL("./philips-reports-reference.json", import.meta.url),
    "utf8",
  ),
).vectors;
export const reportBytes = (name) =>
  Uint8Array.from(Buffer.from(reportVectors[name].hex, "hex"));
export const reportHumidity = () =>
  new Uint8Array(
    readFileSync(new URL("./philips-reports-humidity.bin", import.meta.url)),
  );
export const reportHumidityTruth = () =>
  new Uint8Array(
    readFileSync(
      new URL("./philips-reports-humidity-reference.bin", import.meta.url),
    ),
  );
